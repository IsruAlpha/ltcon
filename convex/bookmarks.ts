import { v } from "convex/values";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { authComponent } from "./auth";
import { getPlanLimits } from "./plans";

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

export const listBookmarks = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getUserId(ctx);
    if (!userId) return [];
    return ctx.db
      .query("bookmarks")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(100);
  },
});

export const isBookmarked = query({
  args: { url: v.string() },
  handler: async (ctx, { url }) => {
    const userId = await getUserId(ctx);
    if (!userId) return false;
    const existing = await ctx.db
      .query("bookmarks")
      .withIndex("by_user_url", (q) => q.eq("userId", userId).eq("url", url))
      .first();
    return !!existing;
  },
});

/** Removes one saved idea by URL. */
export const removeBookmark = mutation({
  args: { url: v.string() },
  handler: async (ctx, { url }) => {
    const userId = await requireUserId(ctx);
    const existing = await ctx.db
      .query("bookmarks")
      .withIndex("by_user_url", (q) => q.eq("userId", userId).eq("url", url))
      .first();
    if (existing) await ctx.db.delete(existing._id);
    return null;
  },
});

export const toggleBookmark = mutation({
  args: {
    url: v.string(),
    title: v.string(),
    description: v.optional(v.string()),
    favicon: v.optional(v.string()),
    image: v.optional(v.string()),
  },
  handler: async (ctx, { url, title, description, favicon, image }) => {
    const userId = await requireUserId(ctx);
    const existing = await ctx.db
      .query("bookmarks")
      .withIndex("by_user_url", (q) => q.eq("userId", userId).eq("url", url))
      .first();

    if (existing) {
      await ctx.db.delete(existing._id);
      return false;
    }

    // Saved ideas are limited per plan.
    const { savedIdeas } = await getPlanLimits(ctx);
    if (Number.isFinite(savedIdeas)) {
      const count = await ctx.db
        .query("bookmarks")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect();
      if (count.length >= savedIdeas) {
        throw new Error(
          `Your plan allows up to ${savedIdeas} saved ideas. Upgrade to save more.`
        );
      }
    }

    await ctx.db.insert("bookmarks", {
      userId,
      url,
      title,
      description,
      favicon,
      image,
      createdAt: Date.now(),
    });
    return true;
  },
});
