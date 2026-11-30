import { v } from "convex/values";
import {
  internalMutation,
  internalQuery,
  query,
  type QueryCtx,
} from "./_generated/server";
import { requireAdmin } from "./submissions";

export const crawlTrigger = v.union(
  v.literal("manual"),
  v.literal("cron"),
  v.literal("http"),
  v.literal("cli"),
);

export const crawledSiteInput = v.object({
  url: v.string(),
  title: v.string(),
  description: v.optional(v.string()),
  image: v.optional(v.string()),
  imageStorageId: v.optional(v.string()),
  favicon: v.optional(v.string()),
  source: v.string(),
  score: v.optional(v.number()),
  crawledAt: v.number(),
});

/**
 * Collapses `https://www.a.com/`, `https://a.com` and `http://a.com` to one key.
 *
 * Tracking parameters (`utm_*` and friends) are dropped: the same gallery is
 * linked from a dozen places with a dozen campaign tags, and without this the
 * crawler published the same site over and over under different URLs.
 */
export function canonicalUrl(url: string): string {
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    const path = parsed.pathname.replace(/\/+$/, "");
    for (const key of [...parsed.searchParams.keys()]) {
      if (/^utm_/i.test(key) || TRACKING_PARAMS.has(key.toLowerCase())) {
        parsed.searchParams.delete(key);
      }
    }
    const search = parsed.searchParams.toString();
    return `${host}${path}${search ? `?${search}` : ""}`;
  } catch {
    return url
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .replace(/\/+$/, "");
  }
}

const TRACKING_PARAMS = new Set([
  "ref",
  "referrer",
  "referral",
  "source",
  "via",
  "fbclid",
  "gclid",
  "mc_cid",
  "mc_eid",
  "igshid",
]);

// ─── Crawled sites ────────────────────────────────────────────────────────────

export const getProjectByUrl = query({
  args: { url: v.string() },
  handler: async (ctx, { url }) => {
    const key = canonicalUrl(url);

    const crawled = await ctx.db.query("crawled_sites").collect();
    const crawledMatch = crawled.find((site) => canonicalUrl(site.url) === key);
    if (crawledMatch) {
      const { imageStorageId } = crawledMatch;
      const image =
        imageStorageId
          ? ((await ctx.storage.getUrl(imageStorageId)) ?? crawledMatch.image)
          : crawledMatch.image;
      return {
        title: crawledMatch.title,
        url: crawledMatch.url,
        description: crawledMatch.description ?? null,
        image: image ?? null,
        favicon: crawledMatch.favicon ?? null,
        source: "crawled" as const,
      };
    }

    const approved = await ctx.db
      .query("submissions")
      .withIndex("by_status", (q) => q.eq("status", "approved"))
      .collect();
    const submissionMatch = approved.find((site) => canonicalUrl(site.url) === key);
    if (submissionMatch) {
      return {
        title: submissionMatch.title,
        url: submissionMatch.url,
        description: submissionMatch.description ?? null,
        image: submissionMatch.image ?? null,
        favicon: null,
        source: "submission" as const,
      };
    }

    return null;
  },
});

export const listCrawledSites = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, { limit }) => {
    // The public projects grid intentionally shows every crawled site. A
    // default cap used to make the "All" filter chip stale as the crawler
    // kept adding projects. Callers can still pass `limit` for bounded views.
    const base = ctx.db.query("crawled_sites").order("desc");
    const sites = limit === undefined ? await base.collect() : await base.take(limit);

    return await Promise.all(
      sites.map(async (site) => {
        const { imageStorageId } = site;
        if (!imageStorageId) return site;

        const screenshot = await ctx.storage.getUrl(imageStorageId);
        if (!screenshot) return site;

        const rest = { ...site };
        delete rest.imageStorageId;
        return { ...rest, image: screenshot };
      }),
    );
  },
});

export const allCrawledSites = internalQuery({
  args: {},
  handler: async (ctx) => await ctx.db.query("crawled_sites").collect(),
});

export const deleteCrawledSite = internalMutation({
  args: { id: v.id("crawled_sites") },
  handler: async (ctx, { id }) => await ctx.db.delete(id),
});

export const setCrawledImageStorage = internalMutation({
  args: { id: v.id("crawled_sites"), storageId: v.string() },
  handler: async (ctx, { id, storageId }) => {
    await ctx.db.patch(id, { imageStorageId: storageId });
  },
});

export const getCrawlState = internalQuery({
  args: {},
  handler: async (ctx) => {
    const approvedSubmissions = await ctx.db
      .query("submissions")
      .withIndex("by_status", (q) => q.eq("status", "approved"))
      .collect();
    const existingSites = await ctx.db.query("crawled_sites").collect();

    const skipUrls = new Set<string>();
    for (const s of approvedSubmissions) skipUrls.add(canonicalUrl(s.url));
    for (const s of existingSites) skipUrls.add(canonicalUrl(s.url));

    return { skipUrls: [...skipUrls] };
  },
});

export const saveCrawledSites = internalMutation({
  args: { sites: v.array(crawledSiteInput) },
  handler: async (ctx, { sites }) => {
    const seen = new Set<string>();
    for (const s of await ctx.db.query("crawled_sites").collect()) {
      seen.add(canonicalUrl(s.url));
    }

    const inserted: string[] = [];
    for (const site of sites) {
      const key = canonicalUrl(site.url);
      if (seen.has(key)) continue;
      seen.add(key);

      const existing = await ctx.db
        .query("crawled_sites")
        .withIndex("by_url", (q) => q.eq("url", site.url))
        .unique();
      if (existing) continue;
      await ctx.db.insert("crawled_sites", site);
      inserted.push(site.url);
    }
    return inserted;
  },
});

// ─── Crawl run log ────────────────────────────────────────────────────────────

export const startCrawlRun = internalMutation({
  args: { trigger: crawlTrigger },
  handler: async (ctx, { trigger }) => {
    return await ctx.db.insert("crawl_runs", {
      startedAt: Date.now(),
      status: "running",
      trigger,
    });
  },
});

export const finishCrawlRun = internalMutation({
  args: {
    id: v.id("crawl_runs"),
    status: v.union(v.literal("success"), v.literal("error")),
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
  },
  handler: async (ctx, args) => {
    const { id, ...patch } = args;
    await ctx.db.patch(id, { ...patch, finishedAt: Date.now() });
  },
});

// ─── Crawl health ────────────────────────────────────────────────────────────

const HEALTH_KEY = "global";

/**
 * Single-row table that tracks whether the crawler is actually working.
 *
 * The crawler used to report "success" for runs that published zero sites,
 * so a dead provider (expired subscription, exhausted credits) looked
 * perfectly healthy on the dashboard. This row is the loud version of that:
 * it records the last attempt, the last success and how many runs have
 * failed in a row.
 */
export const recordCrawlHealth = internalMutation({
  args: {
    ok: v.boolean(),
    crawled: v.number(),
    mode: v.string(),
    providerStatus: v.string(),
    providerMessage: v.optional(v.string()),
    error: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const existing = await ctx.db
      .query("crawl_health")
      .withIndex("by_key", (q) => q.eq("key", HEALTH_KEY))
      .unique();

    if (!existing) {
      await ctx.db.insert("crawl_health", {
        key: HEALTH_KEY,
        lastAttemptAt: now,
        lastSuccessAt: args.ok ? now : undefined,
        lastCrawled: args.crawled,
        consecutiveFailures: args.ok ? 0 : 1,
        lastError: args.ok ? undefined : args.error,
        providerStatus: args.providerStatus,
        providerMessage: args.providerMessage,
        mode: args.mode,
      });
      return;
    }

    await ctx.db.patch(existing._id, {
      lastAttemptAt: now,
      lastSuccessAt: args.ok ? now : existing.lastSuccessAt,
      lastCrawled: args.crawled,
      consecutiveFailures: args.ok ? 0 : (existing.consecutiveFailures ?? 0) + 1,
      lastError: args.ok ? undefined : args.error,
      providerStatus: args.providerStatus,
      providerMessage: args.providerMessage,
      mode: args.mode,
    });
  },
});

/** Public, payload-free health snapshot used by the projects page. */
export const crawlerHealth = query({
  args: {},
  handler: async (ctx) => {
    const row = await ctx.db
      .query("crawl_health")
      .withIndex("by_key", (q) => q.eq("key", HEALTH_KEY))
      .unique();

    if (!row) {
      return {
        healthy: true,
        consecutiveFailures: 0,
        lastSuccessAt: undefined,
        lastAttemptAt: undefined,
        notice: undefined,
      };
    }

    const healthy = (row.consecutiveFailures ?? 0) === 0;

    return {
      healthy,
      consecutiveFailures: row.consecutiveFailures ?? 0,
      lastSuccessAt: row.lastSuccessAt,
      lastAttemptAt: row.lastAttemptAt,
      notice: healthy
        ? undefined
        : "Automatic project discovery is temporarily offline. Curated projects are still here — check back soon.",
    };
  },
});

/** Admin-only health snapshot with the provider details. */
export const crawlHealthAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const row = await ctx.db
      .query("crawl_health")
      .withIndex("by_key", (q) => q.eq("key", HEALTH_KEY))
      .unique();
    return row ?? null;
  },
});

/** Raw health row for the crawler's own retry logic. */
export const getCrawlHealth = internalQuery({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("crawl_health")
      .withIndex("by_key", (q) => q.eq("key", HEALTH_KEY))
      .unique();
  },
});

async function buildCrawlStatus(ctx: QueryCtx) {
  const recentRuns = await ctx.db
    .query("crawl_runs")
    .withIndex("by_startedAt")
    .order("desc")
    .take(10);
  const crawledSites = await ctx.db.query("crawled_sites").collect();
  const health = await ctx.db
    .query("crawl_health")
    .withIndex("by_key", (q) => q.eq("key", HEALTH_KEY))
    .unique();

  return {
    totalSites: crawledSites.length,
    lastRun: recentRuns[0] ?? null,
    recentRuns,
    health: health ?? null,
  };
}

export type CrawlStatus = Awaited<ReturnType<typeof buildCrawlStatus>>;

/** Admin-only status used by the dashboard panel. */
export const crawlStatus = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await buildCrawlStatus(ctx);
  },
});

/** Unauthenticated status used by the HTTP `/crawl/status` endpoint (token-guarded). */
export const crawlStatusInternal = internalQuery({
  args: {},
  handler: async (ctx) => await buildCrawlStatus(ctx),
});

/** Internal admin gate so actions can check the caller's session. */
export const assertAdmin = internalQuery({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return true;
  },
});
