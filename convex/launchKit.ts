import { v } from "convex/values";
import {
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { authComponent } from "./auth";
import { getPlanId, PLAN_LIMITS, PLAN_LIMITS_FULL } from "./plans";

const PERIOD_MS = 30 * 24 * 60 * 60 * 1000;

type AuthUser = { _id?: unknown; id?: unknown; userId?: unknown } | null;

async function getUserId(ctx: QueryCtx | MutationCtx): Promise<string | null> {
  try {
    const identity = await ctx.auth.getUserIdentity();
    if (identity?.subject) return identity.subject;
  } catch {}

  try {
    const user = (await authComponent.getAuthUser(ctx)) as AuthUser;
    if (user) {
      const uid = user._id ?? user.id ?? user.userId;
      if (uid) return String(uid);
    }
  } catch {}

  return null;
}

async function requireUserId(ctx: QueryCtx | MutationCtx): Promise<string> {
  const userId = await getUserId(ctx);
  if (!userId) throw new Error("Not authenticated");
  return userId;
}

/**
 * Usage as 0 once the window has passed. The allowance rides on the same
 * rolling 30-day window as the token pool so both refill together.
 */
function effectiveUsage(record: {
  count: number;
  resetAt: number;
} | null): { used: number; resetAt: number } {
  const now = Date.now();
  if (!record || now > record.resetAt) {
    return { used: 0, resetAt: now + PERIOD_MS };
  }
  return { used: record.count, resetAt: record.resetAt };
}

/**
 * The caller's Launch Kit allowance: how many `design.md` documents they
 * have generated this period, and how many their plan allows.
 */
export const myUsage = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getUserId(ctx);
    const planId = await getPlanId(ctx);
    const limit = PLAN_LIMITS_FULL[planId].designGenerations;

    if (!userId) {
      return {
        plan: planId,
        used: 0,
        limit,
        remaining: limit,
        unlimited: !Number.isFinite(limit),
        resetsAt: null,
      };
    }

    const record = await ctx.db
      .query("launch_kit_usage")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    const usage = effectiveUsage(record);
    const unlimited = !Number.isFinite(limit);

    return {
      plan: planId,
      used: usage.used,
      limit,
      remaining: unlimited ? Number.POSITIVE_INFINITY : Math.max(0, limit - usage.used),
      unlimited,
      resetsAt: usage.resetAt,
    };
  },
});

/** Every document the user has generated, newest first. */
export const listKits = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getUserId(ctx);
    if (!userId) return [];
    return ctx.db
      .query("launch_kits")
      .withIndex("by_user_created", (q) => q.eq("userId", userId))
      .order("desc")
      .take(25);
  },
});

/**
 * Reserves one generation slot against the platform plan.
 *
 * The slot is claimed before the model runs so a burst of requests cannot
 * slip past the plan limit — the limit is enforced here, not in the route.
 * `cancelGeneration` gives the slot back when generation fails.
 */
export const beginGeneration = mutation({
  args: {
    product: v.string(),
    audience: v.string(),
    idea: v.optional(v.string()),
  },
  handler: async (ctx, { product, audience, idea }) => {
    const userId = await requireUserId(ctx);
    const planId = await getPlanId(ctx);
    const limit = PLAN_LIMITS_FULL[planId].designGenerations;

    const record = await ctx.db
      .query("launch_kit_usage")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    const usage = effectiveUsage(record);

    if (Number.isFinite(limit) && usage.used >= limit) {
      if (limit === 0) {
        throw new Error(
          "Platform design documents aren't included on Hobby. Add your own API key in Settings, or upgrade to Pro or Scale."
        );
      }
      throw new Error(
        `You've used all ${limit} design documents on your plan. Upgrade to generate more.`
      );
    }

    const next = usage.used + 1;
    if (record) {
      await ctx.db.patch(record._id, { count: next, resetAt: usage.resetAt });
    } else {
      await ctx.db.insert("launch_kit_usage", {
        userId,
        count: next,
        resetAt: usage.resetAt,
      });
    }

    const kitId = await ctx.db.insert("launch_kits", {
      userId,
      idea: idea?.trim() || `Build a ${product} for ${audience}`,
      product,
      audience,
      style: "",
      status: "pending",
      createdAt: Date.now(),
    });

    return { kitId, used: next, limit };
  },
});

/**
 * Creates a pending kit without consuming the platform allowance. Used when the
 * generation runs on the caller's own (BYOK) API key.
 */
export const beginGenerationByok = mutation({
  args: {
    product: v.string(),
    audience: v.string(),
    idea: v.optional(v.string()),
  },
  handler: async (ctx, { product, audience, idea }) => {
    const userId = await requireUserId(ctx);
    const kitId = await ctx.db.insert("launch_kits", {
      userId,
      idea: idea?.trim() || `Build a ${product} for ${audience}`,
      product,
      audience,
      style: "",
      status: "pending",
      createdAt: Date.now(),
    });
    return { kitId };
  },
});

/**
 * Stores the finished document and optionally charges the platform token pool.
 *
 * Platform generations charge tokens (same pool as chat). BYOK generations
 * run on the caller's own key, so they don't consume platform tokens.
 */
export const completeGeneration = mutation({
  args: {
    kitId: v.id("launch_kits"),
    style: v.string(),
    styleReason: v.optional(v.string()),
    title: v.optional(v.string()),
    content: v.string(),
    tokens: v.number(),
    chargeTokens: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const kit = await ctx.db.get(args.kitId);
    if (!kit || kit.userId !== userId) throw new Error("Not found");

    await ctx.db.patch(args.kitId, {
      style: args.style,
      styleReason: args.styleReason,
      title: args.title,
      content: args.content,
      status: "ready",
      tokensUsed: args.tokens,
    });

    if (args.chargeTokens === false) {
      return { ok: true };
    }

    // Charge the token pool the same way the chat does.
    const existing = await ctx.db
      .query("user_plans")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    const now = Date.now();
    if (existing) {
      const used =
        now > existing.resetAt ? 0 : existing.tokensUsed;
      const resetAt = now > existing.resetAt ? now + PERIOD_MS : existing.resetAt;
      await ctx.db.patch(existing._id, {
        tokensUsed: used + args.tokens,
        resetAt,
      });
    } else {
      await ctx.db.insert("user_plans", {
        userId,
        plan: "hobby",
        tokensUsed: args.tokens,
        tokensLimit: PLAN_LIMITS.hobby,
        resetAt: now + PERIOD_MS,
      });
    }

    return { ok: true };
  },
});

/** Releases a reserved slot when a platform generation failed. */
export const cancelGeneration = mutation({
  args: { kitId: v.id("launch_kits") },
  handler: async (ctx, { kitId }) => {
    const userId = await requireUserId(ctx);
    const kit = await ctx.db.get(kitId);
    if (!kit || kit.userId !== userId) throw new Error("Not found");
    if (kit.status === "ready") return { ok: false };

    const record = await ctx.db
      .query("launch_kit_usage")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    if (record && record.count > 0) {
      await ctx.db.patch(record._id, { count: record.count - 1 });
    }
    await ctx.db.delete(kitId);

    return { ok: true };
  },
});

/** Removes a pending kit that was created for a BYOK generation. */
export const cancelByokGeneration = mutation({
  args: { kitId: v.id("launch_kits") },
  handler: async (ctx, { kitId }) => {
    const userId = await requireUserId(ctx);
    const kit = await ctx.db.get(kitId);
    if (!kit || kit.userId !== userId) throw new Error("Not found");
    if (kit.status === "ready") return { ok: false };
    await ctx.db.delete(kitId);
    return { ok: true };
  },
});
