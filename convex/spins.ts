import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { authComponent } from "./auth";
import { getPlanId, PLAN_LIMITS_FULL } from "./plans";

async function getUserId(ctx: QueryCtx | MutationCtx): Promise<string | null> {
  try {
    const identity = await ctx.auth.getUserIdentity();
    if (identity?.subject) return identity.subject;
  } catch {}

  try {
    const user = (await authComponent.getAuthUser(ctx)) as
      | { _id?: unknown; id?: unknown; userId?: unknown }
      | null;
    if (user) {
      const uid = user._id ?? user.id ?? user.userId;
      if (uid) return String(uid);
    }
  } catch {}

  return null;
}

function todayKey(now = Date.now()) {
  return new Date(now).toISOString().slice(0, 10);
}

/** The signed-in user's spin usage for today, with the plan's daily limit. */
export const mySpinUsage = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getUserId(ctx);
    const planId = await getPlanId(ctx);
    const limit = PLAN_LIMITS_FULL[planId].spinsPerDay;

    if (!userId) {
      return { used: 0, limit, remaining: limit, resetsAt: null };
    }

    const today = todayKey();
    const record = await ctx.db
      .query("spin_usage")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    const used = record && record.date === today ? record.count : 0;
    // Midnight UTC, when the daily allowance starts over.
    const resetsAt = Date.parse(`${today}T00:00:00Z`) + 24 * 60 * 60 * 1000;
    return { used, limit, remaining: Math.max(0, limit - used), resetsAt };
  },
});

/**
 * Records one spin. Throws when the daily allowance for the plan is
 * used up, so the spin page can stop before the reels animate.
 */
export const recordSpin = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getUserId(ctx);
    if (!userId) throw new Error("Please sign in to spin.");

    const planId = await getPlanId(ctx);
    const limit = PLAN_LIMITS_FULL[planId].spinsPerDay;
    const today = todayKey();

    const record = await ctx.db
      .query("spin_usage")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    const used = record && record.date === today ? record.count : 0;
    if (used >= limit) {
      throw new Error(
        `You've used all ${limit} spins on your plan today. Come back tomorrow or upgrade for unlimited spins.`
      );
    }

    const next = used + 1;
    if (record) {
      await ctx.db.patch(record._id, { date: today, count: next });
    } else {
      await ctx.db.insert("spin_usage", { userId, date: today, count: next });
    }

    return { used: next, limit, remaining: Math.max(0, limit - next) };
  },
});
