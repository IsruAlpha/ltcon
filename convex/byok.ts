import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

async function requireUserId(ctx: { auth: { getUserIdentity: () => Promise<{ subject: string } | null> } }) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Not authenticated");
  return identity.subject;
}

/**
 * Public view of the caller's AI settings. Never includes the secret.
 */
export const getMyAiSettings = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    const row = await ctx.db
      .query("user_ai_settings")
      .withIndex("by_user", (q) => q.eq("userId", identity.subject))
      .unique();
    if (!row) return null;
    return {
      configured: true,
      provider: row.provider,
      baseURL: row.baseURL,
      model: row.model,
      keyHint: row.keyHint,
      useForChat: row.useForChat,
      useForLaunchKit: row.useForLaunchKit,
      updatedAt: row.updatedAt,
    };
  },
});

/**
 * Server-only material needed to use the caller's key. The key is encrypted;
 * it must be decrypted with the server's BYOK_ENCRYPTION_KEY and must never be
 * exposed to the browser.
 */
export const getMyAiKeyMaterial = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const row = await ctx.db
      .query("user_ai_settings")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (!row) return null;
    return {
      provider: row.provider,
      baseURL: row.baseURL,
      model: row.model,
      encryptedKey: row.encryptedKey,
      keyIv: row.keyIv,
      keyTag: row.keyTag,
      keyHint: row.keyHint,
      useForChat: row.useForChat,
      useForLaunchKit: row.useForLaunchKit,
    };
  },
});

export const saveAiSettings = mutation({
  args: {
    provider: v.literal("openai-compatible"),
    baseURL: v.string(),
    model: v.string(),
    encryptedKey: v.string(),
    keyIv: v.string(),
    keyTag: v.string(),
    keyHint: v.string(),
    useForChat: v.boolean(),
    useForLaunchKit: v.boolean(),
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const existing = await ctx.db
      .query("user_ai_settings")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, {
        ...args,
        updatedAt: now,
      });
      return { ok: true };
    }
    await ctx.db.insert("user_ai_settings", {
      userId,
      ...args,
      createdAt: now,
      updatedAt: now,
    });
    return { ok: true };
  },
});

export const removeAiSettings = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const existing = await ctx.db
      .query("user_ai_settings")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (existing) await ctx.db.delete(existing._id);
    return { ok: true };
  },
});
