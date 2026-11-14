import { v } from "convex/values";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { authComponent } from "./auth";
import { getPlanLimits } from "./plans";

const ADMIN_EMAILS = ["admin@land.dev", "israelfirew7@gmail.com"];

type AuthUser = {
  _id?: unknown;
  id?: unknown;
  userId?: unknown;
  email?: unknown;
  user?: { email?: unknown };
} | null;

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

async function getUserEmail(ctx: QueryCtx | MutationCtx): Promise<string | null> {
  try {
    const identity = await ctx.auth.getUserIdentity();
    if (identity?.email) return identity.email;
  } catch {}
  try {
    const user = (await authComponent.getAuthUser(ctx)) as AuthUser;
    if (user) {
      if (typeof user.email === "string") return user.email;
      if (typeof user.user?.email === "string") return user.user.email;
    }
  } catch {}
  return null;
}

export async function requireAdmin(ctx: QueryCtx | MutationCtx): Promise<void> {
  const email = await getUserEmail(ctx);
  if (!email || !ADMIN_EMAILS.includes(email.toLowerCase())) {
    throw new Error("Unauthorized: admin access required");
  }
}

export const submitProject = mutation({
  args: {
    title: v.string(),
    url: v.string(),
    description: v.optional(v.string()),
    image: v.optional(v.string()),
  },
  handler: async (ctx, { title, url, description, image }) => {
    const userId = await requireUserId(ctx);
    const user = (await authComponent.getAuthUser(ctx)) as {
      name?: unknown;
      email?: unknown;
    } | null;
    const userName = user?.name ?? user?.email ?? "Anonymous";

    const existing = await ctx.db
      .query("submissions")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const duplicate = existing.find(
      (s) => s.url === url && s.status !== "rejected"
    );
    if (duplicate) throw new Error("You already submitted this URL");

    // Submissions are limited per calendar month, per plan.
    const { submissionsPerMonth } = await getPlanLimits(ctx);
    const monthStart = new Date();
    monthStart.setUTCDate(1);
    monthStart.setUTCHours(0, 0, 0, 0);
    const thisMonth = existing.filter(
      (s) => s.createdAt >= monthStart.getTime()
    ).length;
    if (thisMonth >= submissionsPerMonth) {
      throw new Error(
        `Your plan allows ${submissionsPerMonth} submission${submissionsPerMonth === 1 ? "" : "s"} per month. Upgrade to submit more.`
      );
    }

    return ctx.db.insert("submissions", {
      userId,
      userName: String(userName),
      title,
      url,
      description,
      image,
      status: "pending",
      createdAt: Date.now(),
    });
  },
});

export const listPending = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return ctx.db
      .query("submissions")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .order("desc")
      .take(100);
  },
});

export const listAll = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return ctx.db.query("submissions").order("desc").take(200);
  },
});

export const listApproved = query({
  args: {},
  handler: async (ctx) => {
    return ctx.db
      .query("submissions")
      .withIndex("by_status", (q) => q.eq("status", "approved"))
      .order("desc")
      .take(200);
  },
});

export const listMySubmissions = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getUserId(ctx);
    if (!userId) return [];
    return ctx.db
      .query("submissions")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(50);
  },
});

export const approve = mutation({
  args: { id: v.id("submissions") },
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx);
    await ctx.db.patch(id, {
      status: "approved",
      reviewedAt: Date.now(),
    });
  },
});

export const reject = mutation({
  args: { id: v.id("submissions") },
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx);
    await ctx.db.patch(id, {
      status: "rejected",
      reviewedAt: Date.now(),
    });
  },
});

export const remove = mutation({
  args: { id: v.id("submissions") },
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx);
    await ctx.db.delete(id);
  },
});
