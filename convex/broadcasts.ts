import { v } from "convex/values";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { authComponent } from "./auth";
import { requireAdmin } from "./submissions";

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

/** A fresh Convex upload URL for the admin to POST an image or video to. */
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export type Broadcast = {
  _id: string;
  _creationTime: number;
  title: string;
  body: string;
  kind: "message" | "update";
  imageStorageId?: string;
  videoStorageId?: string;
  changelog?: Array<{
    id: string;
    title: string;
    summary: string;
    iso: string;
    version: string;
    kind: string;
  }>;
  createdAt: number;
  imageUrl: string | null;
  videoUrl: string | null;
  read: boolean;
};

/** Every broadcast, newest first, with media URLs and the caller's read state. */
export const listBroadcasts = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getUserId(ctx);
    const broadcasts = await ctx.db
      .query("broadcasts")
      .order("desc")
      .take(20);

    const reads = userId
      ? await ctx.db
          .query("broadcast_reads")
          .withIndex("by_user", (q) => q.eq("userId", userId))
          .collect()
      : [];
    const readIds = new Set(reads.map((r) => r.broadcastId));

    return await Promise.all(
      broadcasts.map(async (broadcast) => ({
        ...broadcast,
        imageUrl: broadcast.imageStorageId
          ? await ctx.storage.getUrl(broadcast.imageStorageId)
          : null,
        videoUrl: broadcast.videoStorageId
          ? await ctx.storage.getUrl(broadcast.videoStorageId)
          : null,
        read: readIds.has(broadcast._id),
      }))
    );
  },
});

/** How many broadcasts the caller hasn't opened yet. */
export const unreadCount = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getUserId(ctx);
    if (!userId) return 0;

    const broadcasts = await ctx.db
      .query("broadcasts")
      .order("desc")
      .take(20);
    if (broadcasts.length === 0) return 0;

    const reads = await ctx.db
      .query("broadcast_reads")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const readIds = new Set(reads.map((r) => r.broadcastId));

    return broadcasts.filter((b) => !readIds.has(b._id)).length;
  },
});

/** Marks every broadcast as read for the caller. */
export const markAllRead = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const broadcasts = await ctx.db
      .query("broadcasts")
      .order("desc")
      .take(20);
    const reads = await ctx.db
      .query("broadcast_reads")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const readIds = new Set(reads.map((r) => r.broadcastId));

    for (const broadcast of broadcasts) {
      if (readIds.has(broadcast._id)) continue;
      await ctx.db.insert("broadcast_reads", {
        userId,
        broadcastId: broadcast._id,
        readAt: Date.now(),
      });
    }
    return null;
  },
});

/** Sends a broadcast to every user. Admin only. */
export const sendBroadcast = mutation({
  args: {
    title: v.string(),
    body: v.string(),
    kind: v.union(v.literal("message"), v.literal("update")),
    imageStorageId: v.optional(v.id("_storage")),
    videoStorageId: v.optional(v.id("_storage")),
    changelog: v.optional(
      v.array(
        v.object({
          id: v.string(),
          title: v.string(),
          summary: v.string(),
          iso: v.string(),
          version: v.string(),
          kind: v.string(),
        })
      )
    ),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const title = args.title.trim();
    const body = args.body.trim();
    if (!title) throw new Error("Please enter a title.");
    if (!body) throw new Error("Please enter a message.");
    if (title.length > 120) throw new Error("Title must be 120 characters or fewer.");
    if (body.length > 2000) throw new Error("Message must be 2,000 characters or fewer.");
    if (args.changelog && args.changelog.length > 5)
      throw new Error("Attach up to 5 changelog entries.");

    return await ctx.db.insert("broadcasts", {
      title,
      body,
      kind: args.kind,
      ...(args.imageStorageId ? { imageStorageId: args.imageStorageId } : {}),
      ...(args.videoStorageId ? { videoStorageId: args.videoStorageId } : {}),
      ...(args.changelog?.length ? { changelog: args.changelog } : {}),
      createdAt: Date.now(),
    });
  },
});

/** Removes a broadcast and its read records. Admin only. */
export const removeBroadcast = mutation({
  args: { id: v.id("broadcasts") },
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx);
    const reads = await ctx.db
      .query("broadcast_reads")
      .withIndex("by_broadcast", (q) => q.eq("broadcastId", id))
      .collect();
    for (const read of reads) await ctx.db.delete(read._id);
    await ctx.db.delete(id);
    return null;
  },
});
