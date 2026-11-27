import {
  query,
  mutation,
  internalMutation,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { v } from "convex/values";

export const PLAN_LIMITS: Record<string, number> = {
  hobby: 5_000,
  pro: 10_000,
  scale: 60_000,
};

/** Non-token limits per plan. Keep in sync with lib/plans.ts. */
export const PLAN_LIMITS_FULL: Record<
  string,
  {
    savedIdeas: number;
    submissionsPerMonth: number;
    spinsPerDay: number;
    /** Launch Kit `design.md` documents per 30-day period. */
    designGenerations: number;
    earlyModelAccess: boolean;
    csvExport: boolean;
    teamSeats: number;
    prioritySupport: boolean;
  }
> = {
  hobby: {
    savedIdeas: 15,
    submissionsPerMonth: 2,
    spinsPerDay: 5,
    // Platform design.md generation is Pro/Scale only; the library is free.
    designGenerations: 0,
    earlyModelAccess: false,
    csvExport: false,
    teamSeats: 0,
    prioritySupport: false,
  },
  pro: {
    savedIdeas: 50,
    submissionsPerMonth: 10,
    spinsPerDay: 15,
    designGenerations: 3,
    earlyModelAccess: false,
    csvExport: true,
    teamSeats: 0,
    prioritySupport: true,
  },
  scale: {
    savedIdeas: Number.POSITIVE_INFINITY,
    submissionsPerMonth: 30,
    spinsPerDay: Number.POSITIVE_INFINITY,
    designGenerations: 10,
    earlyModelAccess: true,
    csvExport: true,
    teamSeats: 3,
    prioritySupport: true,
  },
};

const PERIOD_MS = 30 * 24 * 60 * 60 * 1000;

/** The caller's plan id, "hobby" when they have no plan row yet. */
export async function getPlanId(
  ctx: QueryCtx | MutationCtx
): Promise<"hobby" | "pro" | "scale"> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return "hobby";
  const plan = await ctx.db
    .query("user_plans")
    .withIndex("by_user", (q) => q.eq("userId", identity.subject))
    .unique();
  return (plan?.plan as "hobby" | "pro" | "scale") ?? "hobby";
}

/** The caller's full plan limits. */
export async function getPlanLimits(ctx: QueryCtx | MutationCtx) {
  const planId = await getPlanId(ctx);
  return { planId, ...PLAN_LIMITS_FULL[planId], tokensLimit: PLAN_LIMITS[planId] };
}

/**
 * Usage counts as 0 once the reset date has passed. Queries can't write in
 * Convex, so every read path derives this instead of relying on a cleanup
 * job — otherwise a user who hit their limit stays blocked forever.
 */
function effectiveUsage(plan: {
  tokensUsed: number;
  resetAt: number;
}): { tokensUsed: number; resetAt: number } {
  const now = Date.now();
  if (now > plan.resetAt) return { tokensUsed: 0, resetAt: now + PERIOD_MS };
  return { tokensUsed: plan.tokensUsed, resetAt: plan.resetAt };
}

export const getUserPlan = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    const plan = await ctx.db
      .query("user_plans")
      .withIndex("by_user", (q) => q.eq("userId", identity.subject))
      .unique();

    if (!plan) {
      return {
        plan: "hobby" as const,
        tokensUsed: 0,
        tokensLimit: PLAN_LIMITS.hobby,
        resetAt: Date.now() + PERIOD_MS,
        ...PLAN_LIMITS_FULL.hobby,
      };
    }

    const usage = effectiveUsage(plan);
    // Always expose the current plan limit (limits may change over time)
    return {
      ...plan,
      ...usage,
      tokensLimit: PLAN_LIMITS[plan.plan] ?? plan.tokensLimit,
      ...PLAN_LIMITS_FULL[plan.plan],
    };
  },
});

export const incrementTokens = mutation({
  args: { tokens: v.number() },
  handler: async (ctx, { tokens }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const existing = await ctx.db
      .query("user_plans")
      .withIndex("by_user", (q) => q.eq("userId", identity.subject))
      .unique();

    if (existing) {
      // A new period started: forget last period's usage before adding.
      const usage = effectiveUsage(existing);
      await ctx.db.patch(existing._id, {
        tokensUsed: usage.tokensUsed + tokens,
        resetAt: usage.resetAt,
      });
    } else {
      await ctx.db.insert("user_plans", {
        userId: identity.subject,
        plan: "hobby",
        tokensUsed: tokens,
        tokensLimit: PLAN_LIMITS.hobby,
        resetAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
      });
    }
  },
});

export const upgradePlan = mutation({
  args: { plan: v.union(v.literal("pro"), v.literal("scale")), receiptRef: v.string() },
  handler: async (ctx, { plan, receiptRef }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    // Prevent the same receipt from being redeemed by anyone twice
    const existingReceipt = await ctx.db
      .query("used_receipts")
      .withIndex("by_ref", (q) => q.eq("ref", receiptRef))
      .unique();
    if (existingReceipt) throw new Error("This receipt has already been used.");

    await ctx.db.insert("used_receipts", {
      userId: identity.subject,
      ref: receiptRef,
      plan,
      usedAt: Date.now(),
    });

    const existing = await ctx.db
      .query("user_plans")
      .withIndex("by_user", (q) => q.eq("userId", identity.subject))
      .unique();

    const now = Date.now();
    const resetAt = now + 30 * 24 * 60 * 60 * 1000;
    if (existing) {
      await ctx.db.patch(existing._id, {
        plan,
        tokensLimit: PLAN_LIMITS[plan],
        tokensUsed: 0,
        resetAt,
      });
    } else {
      await ctx.db.insert("user_plans", {
        userId: identity.subject,
        plan,
        tokensUsed: 0,
        tokensLimit: PLAN_LIMITS[plan],
        resetAt,
      });
    }
  },
});

export const checkTokenLimit = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return { allowed: false, reason: "Not authenticated" };

    const plan = await ctx.db
      .query("user_plans")
      .withIndex("by_user", (q) => q.eq("userId", identity.subject))
      .unique();

    if (!plan) {
      return { allowed: true, tokensUsed: 0, tokensLimit: PLAN_LIMITS.hobby };
    }

    const usage = effectiveUsage(plan);
    // Limits can change between billing periods; enforce the current value
    // rather than the one stored when the plan was purchased.
    const limit = PLAN_LIMITS[plan.plan] ?? plan.tokensLimit;
    const allowed = usage.tokensUsed < limit;
    return {
      allowed,
      tokensUsed: usage.tokensUsed,
      tokensLimit: limit,
      resetAt: usage.resetAt,
      reason: allowed ? undefined : "Token limit reached",
    };
  },
});

/**
 * Server-side plan activation, used by the payment webhooks (Polar).
 *
 * Unlike `upgradePlan` this does not require an end-user identity — it is
 * only reachable from internal code (the Polar webhook route), so it must
 * never be exposed publicly. The receipt reference is recorded in
 * `used_receipts` so a single payment can never be redeemed twice.
 */
export const fulfillUpgrade = internalMutation({
  args: {
    userId: v.string(),
    plan: v.union(v.literal("pro"), v.literal("scale")),
    receiptRef: v.string(),
  },
  handler: async (ctx, { userId, plan, receiptRef }) => {
    if (!userId) throw new Error("Missing user id");

    const existingReceipt = await ctx.db
      .query("used_receipts")
      .withIndex("by_ref", (q) => q.eq("ref", receiptRef))
      .unique();
    if (existingReceipt) return { ok: true, alreadyUsed: true };

    await ctx.db.insert("used_receipts", {
      userId,
      ref: receiptRef,
      plan,
      usedAt: Date.now(),
    });

    const existing = await ctx.db
      .query("user_plans")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    const now = Date.now();
    const resetAt = now + PERIOD_MS;

    if (existing) {
      // A renewal or a no-op webhook must not wipe the user's usage, so the
      // counter is only reset when the plan actually changes.
      const planChanged = existing.plan !== plan;
      await ctx.db.patch(existing._id, {
        plan,
        tokensLimit: PLAN_LIMITS[plan],
        tokensUsed: planChanged ? 0 : existing.tokensUsed,
        resetAt: planChanged ? resetAt : existing.resetAt,
      });
    } else {
      await ctx.db.insert("user_plans", {
        userId,
        plan,
        tokensUsed: 0,
        tokensLimit: PLAN_LIMITS[plan],
        resetAt,
      });
    }

    return { ok: true, alreadyUsed: false };
  },
});

/**
 * Drops a user back to the free tier — used when a Polar subscription is
 * cancelled or expires.
 */
export const downgradePlan = internalMutation({
  args: { userId: v.string() },
  handler: async (ctx, { userId }) => {
    if (!userId) throw new Error("Missing user id");

    const existing = await ctx.db
      .query("user_plans")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (!existing) {
      await ctx.db.insert("user_plans", {
        userId,
        plan: "hobby",
        tokensUsed: 0,
        tokensLimit: PLAN_LIMITS.hobby,
        resetAt: Date.now() + PERIOD_MS,
      });
      return { ok: true };
    }

    if (existing.plan === "hobby") return { ok: true };

    await ctx.db.patch(existing._id, {
      plan: "hobby",
      tokensLimit: PLAN_LIMITS.hobby,
      tokensUsed: 0,
      resetAt: Date.now() + PERIOD_MS,
    });

    return { ok: true };
  },
});

