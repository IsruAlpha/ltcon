import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./submissions";

const NAME_MAX = 100;
const EMAIL_MAX = 254;
const PHONE_MAX = 40;
const MESSAGE_MAX = 5000;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MESSAGE_SOURCE = v.union(
  v.literal("contact"),
  v.literal("dashboard-feedback")
);

export const send = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    message: v.string(),
    phone: v.optional(v.string()),
    source: v.optional(MESSAGE_SOURCE),
  },
  handler: async (ctx, { name, email, message, phone, source }) => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();
    const trimmedPhone = phone?.trim() ?? "";

    if (!trimmedName) throw new Error("Please enter your name.");
    if (trimmedName.length > NAME_MAX)
      throw new Error(`Name must be ${NAME_MAX} characters or fewer.`);

    if (!EMAIL_PATTERN.test(trimmedEmail))
      throw new Error("Please enter a valid email address.");
    if (trimmedEmail.length > EMAIL_MAX)
      throw new Error(`Email must be ${EMAIL_MAX} characters or fewer.`);

    if (!trimmedMessage) throw new Error("Please enter a message.");
    if (trimmedMessage.length > MESSAGE_MAX)
      throw new Error(`Message must be ${MESSAGE_MAX} characters or fewer.`);

    if (trimmedPhone && trimmedPhone.length > PHONE_MAX)
      throw new Error(`Phone must be ${PHONE_MAX} characters or fewer.`);

    return await ctx.db.insert("contactMessages", {
      name: trimmedName,
      email: trimmedEmail,
      message: trimmedMessage,
      ...(trimmedPhone ? { phone: trimmedPhone } : {}),
      source: source ?? "contact",
      createdAt: Date.now(),
    });
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.db
      .query("contactMessages")
      .order("desc")
      .take(200);
  },
});

export const remove = mutation({
  args: { id: v.id("contactMessages") },
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx);
    await ctx.db.delete(id);
    return null;
  },
});
