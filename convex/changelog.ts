import { v } from "convex/values";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { authComponent } from "./auth";

const EMAIL_MAX = 254;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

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

/** The signed-in user's changelog subscription email, or null. */
export const mySubscription = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getUserId(ctx);
    if (!userId) return null;
    const existing = await ctx.db
      .query("changelogSubscribers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    return existing?.email ?? null;
  },
});

/** Subscribe (or update the email of) the signed-in user to release notes. */
export const subscribe = mutation({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const userId = await getUserId(ctx);
    if (!userId) throw new Error("Please sign in to subscribe.");

    const normalized = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(normalized) || normalized.length > EMAIL_MAX)
      throw new Error("Please enter a valid email address.");

    const existing = await ctx.db
      .query("changelogSubscribers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, { email: normalized });
      return null;
    }

    await ctx.db.insert("changelogSubscribers", {
      userId,
      email: normalized,
      createdAt: Date.now(),
    });
    return null;
  },
});

/** Remove the signed-in user's subscription. */
export const unsubscribe = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const existing = await ctx.db
      .query("changelogSubscribers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    if (existing) await ctx.db.delete(existing._id);
    return null;
  },
});
