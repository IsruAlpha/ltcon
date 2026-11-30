import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  conversations: defineTable({
    userId: v.string(),
    title: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_updated", ["userId", "updatedAt"]),
  messages: defineTable({
    conversationId: v.id("conversations"),
    role: v.union(v.literal("user"), v.literal("assistant")),
    content: v.string(),
    createdAt: v.number(),
  }).index("by_conversation", ["conversationId"]),
  bookmarks: defineTable({
    userId: v.string(),
    url: v.string(),
    title: v.string(),
    description: v.optional(v.string()),
    favicon: v.optional(v.string()),
    image: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_url", ["userId", "url"]),
  saved_shares: defineTable({
    userId: v.string(),
    shareId: v.string(),
    ownerName: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_shareId", ["shareId"]),
  submissions: defineTable({
    userId: v.string(),
    userName: v.string(),
    title: v.string(),
    url: v.string(),
    description: v.optional(v.string()),
    image: v.optional(v.string()),
    status: v.union(v.literal("pending"), v.literal("approved"), v.literal("rejected")),
    createdAt: v.number(),
    reviewedAt: v.optional(v.number()),
  })
    .index("by_status", ["status"])
    .index("by_user", ["userId"]),
  contactMessages: defineTable({
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    message: v.string(),
    /** Where the note came from, so the admin can separate feedback from contact. */
    source: v.optional(
      v.union(v.literal("contact"), v.literal("dashboard-feedback"))
    ),
    createdAt: v.number(),
  }),
  changelogSubscribers: defineTable({
    userId: v.string(),
    email: v.string(),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_email", ["email"]),
  crawled_sites: defineTable({
    url: v.string(),
    title: v.string(),
    description: v.optional(v.string()),
    image: v.optional(v.string()),
    imageStorageId: v.optional(v.string()),
    favicon: v.optional(v.string()),
    source: v.string(),
    score: v.optional(v.number()),
    crawledAt: v.number(),
  })
    .index("by_url", ["url"])
    .index("by_crawledAt", ["crawledAt"]),
  crawl_runs: defineTable({
    startedAt: v.number(),
    finishedAt: v.optional(v.number()),
    status: v.union(
      v.literal("running"),
      v.literal("success"),
      v.literal("error"),
    ),
    trigger: v.union(
      v.literal("manual"),
      v.literal("cron"),
      v.literal("http"),
      v.literal("cli"),
    ),
    crawled: v.optional(v.number()),
    failed: v.optional(v.number()),
    errors: v.optional(v.array(v.string())),
    sites: v.optional(v.array(v.string())),
    error: v.optional(v.string()),
    /** Which scraper produced the run: "firecrawl" | "fallback" | "mixed". */
    mode: v.optional(v.string()),
    /** True when the run hit its time budget before finishing the queue. */
    partial: v.optional(v.boolean()),
    /** Health of the paid provider at the time of the run. */
    providerStatus: v.optional(v.string()),
  }).index("by_startedAt", ["startedAt"]),
  /**
   * Single-row table ("key" = "global") that records whether the crawler is
   * actually producing projects. A run that publishes nothing is recorded as
   * a failure here, so a dead provider can never look healthy again.
   */
  crawl_health: defineTable({
    key: v.string(),
    lastAttemptAt: v.number(),
    lastSuccessAt: v.optional(v.number()),
    lastCrawled: v.optional(v.number()),
    consecutiveFailures: v.number(),
    lastError: v.optional(v.string()),
    /** "ok" | "subscription_inactive" | "credits_exhausted" | ... */
    providerStatus: v.string(),
    providerMessage: v.optional(v.string()),
    /** "firecrawl" | "fallback" | "mixed" */
    mode: v.optional(v.string()),
  }).index("by_key", ["key"]),
  user_plans: defineTable({
    userId: v.string(),
    plan: v.union(v.literal("hobby"), v.literal("pro"), v.literal("scale")),
    tokensUsed: v.number(),
    tokensLimit: v.number(),
    resetAt: v.number(),
  })
    .index("by_user", ["userId"]),
  /**
   * Bring-your-own-key AI settings. The API key is stored encrypted at rest;
   * decryption happens only on the server using BYOK_ENCRYPTION_KEY. The raw
   * key is never returned to the client.
   */
  user_ai_settings: defineTable({
    userId: v.string(),
    provider: v.union(v.literal("openai-compatible")),
    baseURL: v.string(),
    model: v.string(),
    /** AES-256-GCM ciphertext (base64). */
    encryptedKey: v.string(),
    /** IV used for encryption (base64). */
    keyIv: v.string(),
    /** Auth tag (base64). */
    keyTag: v.string(),
    /** Last 4 characters of the key, for display only. */
    keyHint: v.string(),
    /** Where the user wants their key used. */
    useForChat: v.boolean(),
    useForLaunchKit: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),
  used_receipts: defineTable({
    userId: v.string(),
    ref: v.string(),
    plan: v.union(v.literal("pro"), v.literal("scale")),
    usedAt: v.number(),
  })
    .index("by_ref", ["ref"])
    .index("by_user", ["userId"]),
  spin_usage: defineTable({
    userId: v.string(),
    /** UTC day the spins belong to, "YYYY-MM-DD". */
    date: v.string(),
    count: v.number(),
  }).index("by_user", ["userId"]),
  /**
   * Launch Kit — a generated `design.md` handed to the user's own coding
   * agent. One document per generation; `status` is "pending" while the
   * model is still writing it.
   */
  launch_kits: defineTable({
    userId: v.string(),
    /** "Build a SaaS platform for indie hackers" */
    idea: v.string(),
    product: v.string(),
    audience: v.string(),
    /** Design style id the document was generated from. */
    style: v.string(),
    /** Document title, e.g. "Inkline — Design System". */
    title: v.optional(v.string()),
    /** The markdown document itself. */
    content: v.optional(v.string()),
    /** Why the generator picked this style, in one sentence. */
    styleReason: v.optional(v.string()),
    status: v.union(v.literal("pending"), v.literal("ready")),
    /** Tokens charged against the user's plan for this document. */
    tokensUsed: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_created", ["userId", "createdAt"]),
  /**
   * Launch Kit generation allowance. Counted per rolling 30-day window so it
   * lines up with the token period.
   */
  launch_kit_usage: defineTable({
    userId: v.string(),
    count: v.number(),
    resetAt: v.number(),
  }).index("by_user", ["userId"]),
  broadcasts: defineTable({
    title: v.string(),
    body: v.string(),
    kind: v.union(v.literal("message"), v.literal("update")),
    imageStorageId: v.optional(v.id("_storage")),
    videoStorageId: v.optional(v.id("_storage")),
    /** Changelog entries attached when kind = "update". */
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
    createdAt: v.number(),
  }).index("by_createdAt", ["createdAt"]),
  broadcast_reads: defineTable({
    userId: v.string(),
    broadcastId: v.id("broadcasts"),
    readAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_broadcast", ["broadcastId"]),
});
