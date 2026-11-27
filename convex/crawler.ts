"use node";

import { readFileSync } from "fs";
import { join, resolve } from "path";
import { v } from "convex/values";
import { action, internalAction } from "./_generated/server";
import type { ActionCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import { canonicalUrl } from "./crawlerQueries";
import {
  extractOutboundLinks,
  extractPageMeta,
  fetchPage,
} from "./crawlerFallback";
import sitesJson from "../public/sites.json";

type CrawlTrigger = "manual" | "cron" | "http" | "cli";

type CrawlResult = {
  crawled: number;
  sites: string[];
  failed: string[];
  /** Which scraper produced the results: firecrawl | fallback | mixed. */
  mode: "firecrawl" | "fallback" | "mixed";
  /** Health of the paid provider (the fallback has no provider). */
  providerStatus: ProviderStatus;
  /** Raw provider error, when there was one. */
  providerMessage?: string | null;
  /** True when the run hit its time budget before finishing the queue. */
  partial: boolean;
  /** Human-readable reason the run produced nothing (when it did). */
  summary?: string;
};

type CrawledSite = {
  url: string;
  title: string;
  description?: string;
  image?: string;
  imageStorageId?: string;
  favicon?: string;
  source: string;
  score?: number;
  crawledAt: number;
};

/**
 * Health of the paid scraping provider. Anything other than "ok" means the
 * crawler fell back to its built-in scraper — the run still works, but the
 * provider needs attention.
 */
type ProviderStatus =
  | "ok"
  | "subscription_inactive"
  | "credits_exhausted"
  | "auth_failed"
  | "rate_limited"
  | "no_api_key"
  | "unknown";

const SEED_URLS = [
  // Already-curated galleries (kept for reference; skipped at crawl time via
  // `loadStaticUrls()` so no credits are spent on them).
  "https://godly.website",
  "https://land-book.com",
  "https://onepagelove.com",
  "https://collectui.com",
  "https://minimal.gallery",
  "https://refero.design",
  "https://uisources.com",
  "https://sidebar.io",
  "https://httpster.net",
  "https://pageflows.com",
  "https://logggos.com",
  "https://crisp.im",
  "https://muz.li",
  "https://mobbin.com",
  "https://saaslandingpage.com",
  "https://www.landingfolio.com",
  // New seeds — each one probe-verified (reachable, not a redirect onto a site
  // we already list) before being added.
  "https://siteinspire.com",
  "https://www.webdesigninspirations.com",
  "https://bestwebsite.gallery",
  "https://www.cssdesignawards.com",
  "https://uigarage.net",
  "https://www.lapa.ninja",
  "https://landing.love",
  "https://www.saaspo.com",
  "https://curated.design",
  "https://www.designshack.net",
  "https://brutalistwebsites.com",
  "https://www.darkmodedesign.com",
  "https://hoverstat.es",
  "https://www.webflow.com/made-in-webflow",
  "https://www.framer.com/marketplace",
  "https://www.littlebigdetails.com",
  "https://fontsinuse.com",
  "https://www.underconsideration.com",
  "https://www.ui-patterns.com",
  "https://www.uxtools.co",
  "https://www.designrush.com/website-design",
  "https://www.themeforest.net",
  "https://creativemarket.com",
  "https://www.figma.com/community",
  "https://www.iconfinder.com",
  "https://www.streamlinehq.com",
  "https://www.squarespace.com/templates",
  "https://www.are.na",
  "https://www.cosmos.so",
  "https://www.github.com/trending",
  "https://www.gatsbyjs.com/showcase",
  "https://www.sitebuilderreport.com/inspiration",
  "https://www.superlist.com",
  // Additional modern & mobile-focused sources
  "https://www.uimovement.com",
  "https://www.inspirationui.com",
  "https://footer.design",
  "https://www.suspendedfactory.com",
  "https://www.mediaqueri.es",
];

/** De-duplicated seed list — the raw list above repeats a few galleries. */
const SEEDS = [...new Set(SEED_URLS)];

/**
 * Budget per run.
 *
 * `MAX_SEEDS_PER_RUN` is deliberately lower than the seed list: a run used to
 * hit every seed on every single day, which is what drained the provider's
 * daily credits in the first place. The list now rotates, so every gallery is
 * still covered — just spread over a few days.
 */
const MAX_SITES_PER_RUN = 25;
const MAX_SEEDS_PER_RUN = 30;
const MAX_CANDIDATES_PER_RUN = 30;
const MAX_DETAIL_HOPS_PER_SEED = 2;
const SEED_CONCURRENCY = 5;
const CANDIDATE_CONCURRENCY = 4;
const AUDIT_CONCURRENCY = 6;
const SAVE_BATCH_SIZE = 5;

/** A Convex action is killed after 10 minutes — stop well before that. */
const RUN_BUDGET_MS = 8 * 60_000;
/**
 * Tail of the budget reserved for phase 2 (probe + publish). A run that
 * spends its whole budget discovering candidate links but never reaches the
 * publishing phase produces nothing — which is exactly the failure mode this
 * reservation prevents.
 */
const PHASE2_RESERVE_MS = 3 * 60_000;

const SCRAPE_TIMEOUT_MS = 15_000;
const PROBE_TIMEOUT_MS = 12_000;

/** Firecrawl renders pages in a browser, so it gets a longer leash. */
const FIRECRAWL_TIMEOUT_MS = 45_000;
const FIRECRAWL_ENDPOINT = "https://api.firecrawl.dev/v2/scrape";
/** The plan allows 11 req/min — stay just under it with a rolling window. */
const FIRECRAWL_MAX_PER_MIN = 10;

function parseEnvFile(contents: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const rawLine of contents.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

/**
 * Convex functions don't read the Next.js `.env.local` on their own, so the key
 * is resolved from the Convex environment first (`npx convex env set
 * FIRECRAWL_API_KEY fc_...`) and only then falls back to the local `.env.local`.
 *
 * Returns `null` instead of throwing: a missing key only means the paid
 * provider is unavailable, and the crawler has a built-in scraper that needs
 * no key at all.
 */
function getApiKey(): string | null {
  const fromEnv =
    process.env.FIRECRAWL_API_KEY?.trim() ||
    process.env.WEBCLAW_API_KEY?.trim();
  if (fromEnv) return fromEnv;

  const candidates = [
    join(process.cwd(), ".env.local"),
    join(process.cwd(), "ltcon", ".env.local"),
    resolve(process.cwd(), "..", ".env.local"),
    resolve(process.cwd(), "..", "..", ".env.local"),
  ];

  for (const file of candidates) {
    try {
      const parsed = parseEnvFile(readFileSync(file, "utf-8"));
      const value =
        parsed.FIRECRAWL_API_KEY?.trim() || parsed.WEBCLAW_API_KEY?.trim();
      if (value) return value;
    } catch {
      // File doesn't exist / isn't readable — try the next candidate.
    }
  }

  return null;
}

function faviconFor(url: string): string {
  const host = new URL(url).hostname;
  return `https://www.google.com/s2/favicons?domain=${host}&sz=128`;
}

const ASSET_EXT =
  /\.(png|jpe?g|gif|webp|svg|ico|css|js|pdf|zip|mp4|webm|mov|mp3|woff2?|ttf|eot)(\?.*)?$/i;

/** Pulls every outbound http(s) link out of a markdown document. */
function extractLinks(markdown: string, base: string): string[] {
  const urls = new Set<string>();
  const patterns = [/\]\(([^)\s]+)\)/g, /(https?:\/\/[^\s)"'<>]+)/g];

  for (const pattern of patterns) {
    for (const match of markdown.matchAll(pattern)) {
      const raw = match[1] ?? match[0];
      try {
        const resolved = new URL(raw, base);
        if (resolved.protocol !== "http:" && resolved.protocol !== "https:") {
          continue;
        }
        resolved.hash = "";
        if (ASSET_EXT.test(resolved.pathname)) continue;
        urls.add(resolved.toString());
      } catch {
        // Unparseable candidate — ignore it.
      }
    }
  }
  return [...urls];
}

/**
 * Curated entries from `public/sites.json` are already on the grid, so
 * crawling them again would only burn scrape credits. The list is imported
 * (not read from disk) because Convex actions run in the cloud, where the
 * project files don't exist.
 */
const CURATED_URLS = new Set(
  sitesJson
    .map((entry: { url?: unknown }) => entry.url)
    .filter((url): url is string => typeof url === "string" && url.trim().length > 0)
    .map((url) => canonicalUrl(url)),
);

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
const SCREENSHOT_TIMEOUT_MS = 45_000;

/**
 * Links that are technically reachable but never belong on the grid: footer
 * legal pages, OAuth/sign-in error bounces, Product Hunt badges, etc.
 */
const BAD_TARGET_HOSTS = new Set([
  "accounts.google.com",
  "login.microsoftonline.com",
  "www.producthunt.com",
]);
const BAD_TARGET_PATH =
  /\/(legal|terms(-of-use)?|privacy|cookies|imprint|signin|sign-in|login|log-in|signup|sign-up|oauth|auth|error|404|not-found|opt-out|unsubscribe|status)(\/|$|[?#])/i;
const BAD_TARGET_QUERY = /(authError|oauth|[?&]error=)/i;

/**
 * Corporate subdomains that are never the showcased site itself: status
 * pages, job boards, newsrooms, help centres, checkout funnels. Galleries
 * link to them alongside the real card links.
 */
const BAD_SUBDOMAINS = new Set([
  "status",
  "jobs",
  "careers",
  "newsroom",
  "engineering",
  "developers",
  "docs",
  "support",
  "help",
  "forum",
  "community",
  "brand",
  "checkout",
  "ambassadors",
  "contributor",
  "contributors",
  "trust",
  "partners",
  "affiliates",
  "investors",
  "press",
]);

/** Tracking junk (`utm_*`, `gclid`, …) that only makes card URLs ugly. */
const TRACKING_PARAM =
  /^(utm_[a-z]+|mkcid|mkrid|srsltid|ref|ref_|gclid|fbclid|mc_cid|mc_eid|cmpid|campaign)$/i;

/** Removes tracking parameters so the published card URL is the clean one. */
function stripTrackingParams(url: string): string {
  try {
    const parsed = new URL(url);
    for (const key of [...parsed.searchParams.keys()]) {
      if (TRACKING_PARAM.test(key)) parsed.searchParams.delete(key);
    }
    parsed.hash = "";
    return parsed.toString();
  } catch {
    return url;
  }
}

/**
 * Social / CDN hosts that show up in gallery navigation. They are never a
 * "showcased site", they are just links the gallery links out to.
 */
const NON_SITE_HOSTS = new Set([
  "facebook.com",
  "m.facebook.com",
  "twitter.com",
  "x.com",
  "instagram.com",
  "linkedin.com",
  "youtube.com",
  "youtu.be",
  "pinterest.com",
  "reddit.com",
  "t.me",
  "telegram.me",
  "whatsapp.com",
  "discord.com",
  "discord.gg",
  "t.co",
  "bit.ly",
  "mailto",
]);

function badTargetReason(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (BAD_TARGET_HOSTS.has(host)) return `link goes to ${host}, not the site itself`;
    if (NON_SITE_HOSTS.has(host)) return `link goes to ${host}, not a site`;
    // status.squarespace.com, jobs.magnific.com, checkout-entrova… — the
    // corporate subdomain is never the site a gallery is showcasing.
    const label = host.replace(/^www\./, "").split(".")[0];
    if (
      BAD_SUBDOMAINS.has(label) ||
      [...BAD_SUBDOMAINS].some((bad) => label.startsWith(`${bad}-`))
    ) {
      return `link goes to the ${label} subdomain, not the site itself`;
    }
    if (BAD_TARGET_PATH.test(parsed.pathname)) {
      return `link lands on a non-site page (${parsed.pathname})`;
    }
    if (BAD_TARGET_QUERY.test(parsed.search)) return "link lands on a login/error page";
    return null;
  } catch {
    return "unparseable URL";
  }
}

type ProbeResult = { ok: boolean; reason?: string; finalUrl?: string };

/**
 * Reachability gate for anything we publish on /projects. Follows redirects
 * and rejects SSL / DNS / gateway failures (Cloudflare 525, dead domains,
 * timeouts) plus any other 5xx, so broken links never reach the grid. 4xx is
 * deliberately kept: bot walls (403/429) still work fine in a real browser.
 * The final URL is returned so redirects onto an already-listed site can be
 * detected instead of publishing a second copy of the same gallery.
 */
async function probeReachable(url: string): Promise<ProbeResult> {
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
      headers: { "user-agent": BROWSER_UA, accept: "text/html,*/*" },
    });
    if (res.body) {
      try {
        await res.body.cancel();
      } catch {
        // Body already consumed / connection closed — the status is what matters.
      }
    }

    if (res.status >= 500) return { ok: false, reason: `HTTP ${res.status}` };

    if (res.url) {
      try {
        const target = new URL(res.url);
        if (target.protocol !== "http:" && target.protocol !== "https:") {
          return { ok: false, reason: `redirected to ${target.protocol}` };
        }
      } catch {
        return { ok: false, reason: "invalid redirect target" };
      }
    }

    return { ok: true, finalUrl: res.url };
  } catch (error) {
    const cause = (error as { cause?: { code?: string } })?.cause;
    const reason = cause?.code ?? (error as Error)?.name ?? "unreachable";
    return { ok: false, reason };
  }
}

// ─── Provider abstraction ────────────────────────────────────────────────────

type ScrapedPage = {
  links: string[];
  title?: string;
  description?: string;
  image?: string;
  provider: "firecrawl" | "fallback";
};

/** A scrape attempt: the page, or the reason there isn't one. */
type ScrapeOutcome = { page: ScrapedPage | null; reason?: string };

/** Error raised by the Firecrawl HTTP API. */
class FirecrawlError extends Error {
  readonly status: number;
  readonly code: string | null;
  constructor(message: string, status: number, code: string | null = null) {
    super(message);
    this.name = "FirecrawlError";
    this.status = status;
    this.code = code;
  }
}

/**
 * Classifies a Firecrawl failure.
 *
 * `blocked` means "stop calling the provider for this run": the key is wrong,
 * the account is out of credits, or the API rejected us outright. Those are
 * account-level problems — retrying the other 70 seeds only wastes time, and
 * is exactly what made the crawler look alive while producing nothing.
 */
function classifyProviderError(error: unknown): {
  status: ProviderStatus;
  message: string;
  blocked: boolean;
} {
  const message = error instanceof Error ? error.message : String(error);
  const status =
    error instanceof FirecrawlError
      ? error.status
      : (error as { status?: number })?.status;

  if (status === 401) {
    return { status: "auth_failed", message, blocked: true };
  }
  if (status === 402) {
    return { status: "credits_exhausted", message, blocked: true };
  }
  if (status === 403) {
    // Firecrawl also 403s individual sites it refuses to scrape ("we do not
    // support this site") — that is a per-page problem, not an account one.
    // Only an account-level code (terms, subscription) disables the provider;
    // anything else falls back for just this page.
    const accountLevel =
      /subscription|plan|terms_required|third_party_data/i.test(message);
    return accountLevel
      ? { status: "subscription_inactive", message, blocked: true }
      : { status: "unknown", message, blocked: false };
  }
  if (status === 429) {
    // Rate limits reset within a minute — transient, so the provider stays
    // enabled and only this page falls back to the built-in scraper.
    return { status: "rate_limited", message, blocked: false };
  }
  return { status: "unknown", message, blocked: false };
}

/**
 * Scrapes pages with the paid provider (Firecrawl) when it works and with
 * the built-in scraper when it does not.
 *
 * The provider is only disabled for the rest of the run after an
 * account-level failure, so one flaky page never takes the whole pipeline
 * down — but a dead key stops the run from burning 70 more calls
 * against an API that will refuse every one of them.
 */
class Scraper {
  private apiKey: string | null;
  private providerBlocked = false;
  providerStatus: ProviderStatus = "unknown";
  providerMessage: string | null = null;
  private readonly modes = new Set<"firecrawl" | "fallback">();
  /** Timestamps of recent Firecrawl calls, for the per-minute rate window. */
  private readonly recentCalls: number[] = [];

  constructor(apiKey: string | null) {
    if (apiKey) {
      this.apiKey = apiKey;
      this.providerStatus = "ok";
    } else {
      this.apiKey = null;
      this.providerStatus = "no_api_key";
      this.providerMessage =
        "FIRECRAWL_API_KEY is not set — using the built-in scraper.";
    }
  }

  get mode(): "firecrawl" | "fallback" | "mixed" {
    if (this.modes.size > 1) return "mixed";
    if (this.modes.has("firecrawl")) return "firecrawl";
    if (this.modes.has("fallback")) return "fallback";
    return "fallback";
  }

  /**
   * True while the paid provider can still be used. When it is gone the
   * built-in scraper takes over — and because it costs nothing but an HTTP
   * request, the crawl is no longer capped by a credit budget.
   */
  get providerAvailable(): boolean {
    return this.apiKey !== null && !this.providerBlocked;
  }

  async scrape(
    url: string,
    kind: "seed" | "meta",
    deadline?: number,
  ): Promise<ScrapeOutcome> {
    if (this.apiKey && !this.providerBlocked) {
      const reserved = await this.waitForRateSlot(deadline);
      if (reserved) {
        try {
          return { page: await this.firecrawlScrape(url, kind) };
        } catch (error) {
          const classified = classifyProviderError(error);
          if (classified.blocked) {
            this.providerBlocked = true;
            this.providerStatus = classified.status;
            this.providerMessage = classified.message;
          } else if (classified.status === "rate_limited") {
            // Surface the limit on the dashboard without disabling the provider.
            this.providerStatus = "rate_limited";
            this.providerMessage = classified.message;
          }
          // Fall through: the built-in scraper handles this page (and the rest
          // of the run when the provider is dead).
        }
      }
    }
    return await this.fallbackScrape(url, kind);
  }

  /**
   * Spaces Firecrawl calls so the run never exceeds the plan's per-minute
   * request limit. Waiting here is cheaper than being 429'd: a rejected call
   * still costs time, and the built-in fallback for that page would have to
   * fight the same bot walls the paid provider exists to get past.
   *
   * Returns false when the wait would overrun `deadline` — the caller then
   * uses the built-in scraper instead of burning the run's time budget.
   */
  private async waitForRateSlot(deadline?: number): Promise<boolean> {
    while (true) {
      const now = Date.now();
      while (
        this.recentCalls.length > 0 &&
        now - this.recentCalls[0] >= 60_000
      ) {
        this.recentCalls.shift();
      }
      if (this.recentCalls.length < FIRECRAWL_MAX_PER_MIN) break;
      const waitMs = Math.max(
        250,
        60_000 - (now - this.recentCalls[0]) + 250,
      );
      if (deadline !== undefined && now + waitMs > deadline) return false;
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
    this.recentCalls.push(Date.now());
    return true;
  }

  private async firecrawlScrape(
    url: string,
    kind: "seed" | "meta",
  ): Promise<ScrapedPage> {
    const res = await fetch(FIRECRAWL_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        url,
        // Seeds need every outbound link on the page (nav cards included);
        // meta scrapes only need the page's own metadata.
        formats: kind === "seed" ? ["markdown", "links"] : ["markdown"],
        onlyMainContent: kind === "meta",
        timeout: 30_000,
      }),
      signal: AbortSignal.timeout(FIRECRAWL_TIMEOUT_MS),
    });

    let payload: {
      success?: boolean;
      error?: string;
      code?: string;
      data?: {
        markdown?: string;
        links?: string[];
        metadata?: Record<string, unknown>;
      };
    };
    try {
      payload = (await res.json()) as typeof payload;
    } catch {
      throw new FirecrawlError(
        `Firecrawl returned a non-JSON response (HTTP ${res.status})`,
        res.status,
      );
    }

    if (!res.ok || payload.success === false) {
      throw new FirecrawlError(
        payload.error ?? `Firecrawl request failed (HTTP ${res.status})`,
        res.status,
        payload.code ?? null,
      );
    }

    const data = payload.data;
    if (!data) {
      throw new FirecrawlError("Firecrawl returned no data", res.status);
    }

    const metadata = (data.metadata ?? {}) as Record<string, unknown>;
    this.modes.add("firecrawl");

    const title =
      typeof metadata.title === "string" && metadata.title.trim()
        ? metadata.title
        : undefined;
    const description =
      typeof metadata.description === "string" && metadata.description.trim()
        ? metadata.description
        : undefined;
    const image =
      typeof metadata.ogImage === "string" && metadata.ogImage.startsWith("http")
        ? metadata.ogImage
        : typeof metadata.og_image === "string" &&
            metadata.og_image.startsWith("http")
          ? metadata.og_image
          : undefined;

    const markdown = data.markdown ?? "";
    const nativeLinks = Array.isArray(data.links) ? data.links : [];
    const links =
      kind === "seed"
        ? [
            ...new Set([
              ...nativeLinks.map((link) => {
                try {
                  return new URL(link, url).toString();
                } catch {
                  return link;
                }
              }),
              ...extractLinks(markdown, url),
            ]),
          ]
        : [];

    return {
      links,
      title,
      description,
      image,
      provider: "firecrawl",
    };
  }

  private async fallbackScrape(
    url: string,
    kind: "seed" | "meta",
  ): Promise<ScrapeOutcome> {
    const page = await fetchPage(url, { timeoutMs: SCRAPE_TIMEOUT_MS });
    if (!page.ok || !page.html) {
      return { page: null, reason: page.reason ?? "no readable content" };
    }

    this.modes.add("fallback");

    const meta = extractPageMeta(page.html, page.url);
    return {
      page: {
        links: kind === "seed" ? extractOutboundLinks(page.html, page.url) : [],
        title: meta.title,
        description: meta.description,
        image: meta.image,
        provider: "fallback",
      },
    };
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

function pathDepth(url: string): number {
  try {
    return new URL(url).pathname.split("/").filter(Boolean).length;
  } catch {
    return 99;
  }
}

/**
 * Rotates through the seed list so a run only touches `take` galleries, but
 * every gallery is still covered over a few days. A run that scraped all 60+
 * seeds every day burned the provider's daily credit allowance in two days.
 */
function rotatingSeeds(all: string[], take: number, dayIndex: number): string[] {
  if (all.length <= take) return all;
  const start = (dayIndex * take) % all.length;
  const out: string[] = [];
  for (let i = 0; i < take; i++) out.push(all[(start + i) % all.length]);
  return out;
}

/** Runs `fn` over `items` with at most `limit` in flight at once. */
async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;

  const workers = Array.from(
    { length: Math.max(1, Math.min(limit, items.length)) },
    async () => {
      while (true) {
        const index = cursor++;
        if (index >= items.length) return;
        results[index] = await fn(items[index], index);
      }
    },
  );

  await Promise.all(workers);
  return results;
}

/**
 * Above-the-fold capture of a landing page (1280×800, no full page) used as
 * the card image when a page ships no usable og:image. Requires
 * `SCREENSHOTONE_ACCESS_KEY` in the Convex environment.
 */
async function captureScreenshot(url: string): Promise<Blob | null> {
  const accessKey = process.env.SCREENSHOTONE_ACCESS_KEY?.trim();
  if (!accessKey) return null;

  // The API's own docs say network errors are safe to retry — one retry
  // turns most transient failures into a capture.
  for (let attempt = 0; attempt < 2; attempt++) {
    const blob = await captureOnce(accessKey, url);
    if (blob) return blob;
    if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 1500));
  }

  // A few sites (logggos.com) refuse the API's TLS handshake but answer fine
  // over plain http — one last capture over http before giving up.
  if (url.startsWith("https://")) {
    const blob = await captureOnce(accessKey, `http://${url.slice("https://".length)}`);
    if (blob) return blob;
  }
  return null;
}

async function captureOnce(accessKey: string, url: string): Promise<Blob | null> {
  const endpoint = new URL("https://api.screenshotone.com/take");
  endpoint.searchParams.set("access_key", accessKey);
  endpoint.searchParams.set("url", url);
  endpoint.searchParams.set("format", "jpg");
  endpoint.searchParams.set("viewport_width", "1280");
  endpoint.searchParams.set("viewport_height", "800");
  endpoint.searchParams.set("full_page", "false");
  endpoint.searchParams.set("delay", "1");
  endpoint.searchParams.set("image_quality", "85");
  endpoint.searchParams.set("device_scale_factor", "1");
  // Gallery sites often answer scrapers with 429/403 bot walls while they
  // render fine in a real browser — capture the page anyway.
  endpoint.searchParams.set("ignore_host_errors", "true");

  try {
    const res = await fetch(endpoint, {
      signal: AbortSignal.timeout(SCREENSHOT_TIMEOUT_MS),
    });
    const contentType = res.headers.get("content-type") ?? "";

    if (!res.ok || !contentType.startsWith("image/")) {
      if (res.body) {
        try {
          await res.body.cancel();
        } catch {
          // Ignore — we are dropping the response anyway.
        }
      }
      return null;
    }

    const bytes = await res.arrayBuffer();
    if (bytes.byteLength < 1024) return null;
    return new Blob([bytes], { type: "image/jpeg" });
  } catch {
    return null;
  }
}

/** Stores the capture and returns its storage id, or null when unavailable. */
async function storeScreenshot(
  ctx: ActionCtx,
  url: string,
  deadline: number,
): Promise<string | null> {
  // A capture can take up to ~45s. Never start one that cannot finish
  // inside the run budget — the card falls back to the favicon instead.
  if (Date.now() > deadline - 60_000) return null;
  const blob = await captureScreenshot(url);
  if (!blob) return null;
  return await ctx.storage.store(blob);
}

// ─── Crawl pipeline ──────────────────────────────────────────────────────────

async function performCrawl(
  ctx: ActionCtx,
  trigger: CrawlTrigger,
): Promise<CrawlResult> {
  const runId = await ctx.runMutation(internal.crawlerQueries.startCrawlRun, {
    trigger,
  });

  try {
    const result = await crawlAndSave(ctx);

    // A run that published nothing is NOT a success. Recording it as one is
    // exactly how a dead provider went unnoticed for a month.
    const ok = result.crawled > 0;

    await ctx.runMutation(internal.crawlerQueries.finishCrawlRun, {
      id: runId,
      status: ok ? "success" : "error",
      crawled: result.crawled,
      failed: result.failed.length,
      errors: result.failed.slice(0, 50),
      sites: result.sites,
      error: ok ? undefined : result.summary,
      mode: result.mode,
      partial: result.partial,
      providerStatus: result.providerStatus,
    });

    await ctx.runMutation(internal.crawlerQueries.recordCrawlHealth, {
      ok,
      crawled: result.crawled,
      mode: result.mode,
      providerStatus: result.providerStatus,
      providerMessage: result.providerMessage ?? undefined,
      error: ok ? undefined : result.summary,
    });

    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    await ctx.runMutation(internal.crawlerQueries.finishCrawlRun, {
      id: runId,
      status: "error",
      error: message,
    });

    await ctx.runMutation(internal.crawlerQueries.recordCrawlHealth, {
      ok: false,
      crawled: 0,
      mode: "fallback",
      providerStatus: "unknown",
      providerMessage: undefined,
      error: message,
    });

    throw error;
  }
}

async function crawlAndSave(ctx: ActionCtx): Promise<CrawlResult> {
  const deadline = Date.now() + RUN_BUDGET_MS;
  // Phase 1 must yield before the reserve so phase 2 (which publishes) always
  // gets its share of the budget — even when Firecrawl's rate limit slows
  // discovery to ~10 requests/minute.
  const phase1Deadline = deadline - PHASE2_RESERVE_MS;
  const scraper = new Scraper(getApiKey());

  const { skipUrls } = await ctx.runQuery(internal.crawlerQueries.getCrawlState, {});
  const skip = new Set(skipUrls);
  for (const curated of CURATED_URLS) skip.add(curated);

  const collected = new Set<string>(skip);
  const seedHosts = new Set(SEEDS.map((seed) => hostOf(seed)));

  const failed: string[] = [];
  const candidates: { url: string; source: string }[] = [];
  let partial = false;

  // ── Phase 1: scrape seed galleries and collect the outbound links to the
  // actual showcased sites. (Previously we re-scraped the seed galleries
  // themselves, which were all already in the DB — so every run found 0 new
  // sites after Oct 2.)
  // Each candidate remembers which seed linked it, so the grid can interleave
  // sites by their originating gallery instead of lumping every crawl in one
  // "firecrawl" bucket.
  const dayIndex = Math.floor(Date.now() / 86_400_000);
  // With the paid provider we stay inside a credit budget and rotate through
  // the seed list. Without it the built-in scraper costs nothing but an HTTP
  // request, so every seed is fair game.
  const seeds = scraper.providerAvailable
    ? rotatingSeeds(SEEDS, MAX_SEEDS_PER_RUN, dayIndex)
    : SEEDS;

  await mapWithConcurrency(seeds, SEED_CONCURRENCY, async (seed) => {
    if (Date.now() > phase1Deadline) {
      partial = true;
      return;
    }

    const probe = await probeReachable(seed);
    if (!probe.ok) {
      failed.push(`${seed}: skipped, unreachable (${probe.reason})`);
      return;
    }

    const outcome = await scraper.scrape(seed, "seed", phase1Deadline);
    if (!outcome.page) {
      failed.push(`${seed}: ${outcome.reason ?? "no readable content returned"}`);
      return;
    }
    const page = outcome.page;

    const external: string[] = [];
    const detailPages: string[] = [];

    for (const link of page.links) {
      const host = hostOf(link);
      if (!host) continue;

      // Links back into a seed gallery are either the gallery's own
      // navigation or a detail page that links out to the showcased site.
      if (seedHosts.has(host)) {
        if (pathDepth(link) > 0 && pathDepth(link) <= 2) detailPages.push(link);
        continue;
      }

      // Reject legal/login/error/badge links that a gallery page lists
      // alongside the real card links.
      if (badTargetReason(link)) continue;

      external.push(link);
    }

    // Second hop: galleries often link to their own detail page, which is
    // where the actual site lives. Follow a couple of those per seed.
    for (const detail of detailPages.slice(0, MAX_DETAIL_HOPS_PER_SEED)) {
      if (Date.now() > phase1Deadline) {
        partial = true;
        break;
      }
      const detailOutcome = await scraper.scrape(detail, "seed", phase1Deadline);
      if (!detailOutcome.page) continue;
      for (const link of detailOutcome.page.links) {
        const host = hostOf(link);
        if (!host || seedHosts.has(host)) continue;
        if (badTargetReason(link)) continue;
        external.push(link);
      }
    }

    for (const link of external) {
      const key = canonicalUrl(link);
      if (collected.has(key)) continue;
      collected.add(key);
      candidates.push({ url: link, source: seed });
    }
  });

  // ── Phase 2: probe + scrape the discovered candidate sites and publish
  // them. Candidates whose URL is a bare root are the showcased sites
  // themselves, so they come first.
  const ordered = candidates
    .slice()
    .sort((a, b) => pathDepth(a.url) - pathDepth(b.url))
    .slice(0, MAX_CANDIDATES_PER_RUN);

  const sites: CrawledSite[] = [];
  const inserted: string[] = [];
  let batch: CrawledSite[] = [];

  const flush = async (): Promise<void> => {
    if (batch.length === 0) return;
    // Swap the buffer out *before* awaiting the write: another worker can
    // push into `batch` while the mutation is in flight, and clearing it
    // afterwards would throw those sites away.
    const pending = batch;
    batch = [];
    const saved = await ctx.runMutation(internal.crawlerQueries.saveCrawledSites, {
      sites: pending,
    });
    inserted.push(...saved);
  };

  await mapWithConcurrency(ordered, CANDIDATE_CONCURRENCY, async (candidate) => {
    if (Date.now() > deadline) {
      partial = true;
      return;
    }
    if (sites.length >= MAX_SITES_PER_RUN) return;

    const url = candidate.url;
    const probe = await probeReachable(url);
    if (!probe.ok) {
      failed.push(`${url}: skipped, unreachable (${probe.reason})`);
      return;
    }

    // Publish the post-redirect address, not a stale intermediate. If the
    // redirect lands on a login/legal/error page (or a blocked intermediary
    // like accounts.google.com), drop the site instead of confusing users.
    const publishUrl = stripTrackingParams(
      probe.finalUrl && probe.finalUrl.startsWith("http") ? probe.finalUrl : url,
    );
    const badReason = badTargetReason(publishUrl);
    if (badReason) {
      failed.push(`${url}: skipped, ${badReason}`);
      return;
    }
    const publishKey = canonicalUrl(publishUrl);
    if (collected.has(publishKey) && publishKey !== canonicalUrl(url)) {
      // Redirects onto a site we already crawl — would render a duplicate card.
      failed.push(`${url}: skipped, redirects to already-listed ${publishKey}`);
      return;
    }
    collected.add(publishKey);

    const outcome = await scraper.scrape(publishUrl, "meta", deadline);
    if (!outcome.page) {
      failed.push(`${url}: ${outcome.reason ?? "no readable content returned"}`);
      return;
    }
    const page = outcome.page;

    const host = new URL(publishUrl).hostname;
    const title = page.title?.trim() ? page.title.slice(0, 200) : host;
    const site: CrawledSite = {
      url: publishUrl,
      title,
      favicon: faviconFor(publishUrl),
      // The seed gallery that linked this site — the grid round-robins
      // these so one gallery's finds never bunch together.
      source: candidate.source,
      score: Math.floor(Math.random() * 30) + 70,
      crawledAt: Date.now(),
    };
    if (page.description) site.description = page.description.slice(0, 500);
    if (page.image) site.image = page.image;

    if (!site.image) {
      const storageId = await storeScreenshot(ctx, publishUrl, deadline);
      if (storageId) site.imageStorageId = storageId;
    }

    sites.push(site);
    batch.push(site);

    // Save in small batches so a run that gets killed (or hits the action
    // time limit) keeps everything it already found.
    if (batch.length >= SAVE_BATCH_SIZE) {
      await flush();
    }
  });

  await flush();

  const providerStatus = scraper.providerStatus;
  const providerMessage = scraper.providerMessage;

  if (inserted.length === 0) {
    const reason =
      candidates.length === 0
        ? "No candidate sites could be discovered from the seed galleries."
        : `Discovered ${candidates.length} candidate site(s) but none could be published.`;
    failed.push(reason);
  }

  const summary =
    inserted.length === 0
      ? [
          reasonText(failed),
          providerMessage ? `Provider: ${providerMessage}` : undefined,
        ]
          .filter(Boolean)
          .join(" — ")
      : undefined;

  return {
    crawled: inserted.length,
    sites: inserted,
    failed,
    mode: scraper.mode,
    providerStatus,
    providerMessage,
    partial,
    summary,
  };
}

function reasonText(failures: string[]): string {
  const counts = new Map<string, number>();
  for (const failure of failures) {
    const key = failure.includes(": ")
      ? failure.slice(failure.indexOf(": ") + 2)
      : failure;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const top = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([reason, count]) => (count > 1 ? `${reason} (${count}×)` : reason));
  return top.join("; ");
}

// ─── Crawl actions ───────────────────────────────────────────────────────────

/**
 * Public crawl actions accept either an admin session (dashboard button) or a
 * shared secret (CLI / external automation). The secret is `CRAWL_SECRET` when
 * set, otherwise the Firecrawl API key.
 */
async function authorize(ctx: ActionCtx, secret?: string): Promise<void> {
  const expected = (
    process.env.CRAWL_SECRET?.trim() ||
    process.env.FIRECRAWL_API_KEY?.trim() ||
    process.env.WEBCLAW_API_KEY?.trim() ||
    ""
  ).trim();

  if (secret && expected && secret === expected) return;

  await ctx.runQuery(internal.crawlerQueries.assertAdmin, {});
}

/** Manual trigger from the admin dashboard (admin session required). */
export const triggerCrawl = action({
  args: { secret: v.optional(v.string()) },
  handler: async (ctx, { secret }): Promise<CrawlResult> => {
    await authorize(ctx, secret);
    return await performCrawl(ctx, "manual");
  },
});

/** CLI / script trigger: `npx convex run crawler:runCrawl '{"secret":"..."}'`. */
export const runCrawl = action({
  args: { secret: v.optional(v.string()) },
  handler: async (ctx, { secret }): Promise<CrawlResult> => {
    await authorize(ctx, secret);
    return await performCrawl(ctx, "cli");
  },
});

/** Target of `convex/crons.ts`. */
export const crawlScheduled = internalAction({
  args: {},
  handler: async (ctx): Promise<CrawlResult> => await performCrawl(ctx, "cron"),
});

/**
 * Self-healing retry.
 *
 * A crawl counts as fresh when it published at least one site. When the last
 * successful run is stale this fires a new one — so a pipeline that broke
 * (expired provider, network outage, a site that changed shape) recovers on
 * its own instead of waiting for the next daily cron. Runs that already
 * succeeded are never repeated, and a failed attempt is left alone for a few
 * hours so a broken provider can't turn into a request flood.
 */
const FRESH_SUCCESS_MS = 20 * 60 * 60_000;
const RECENT_ATTEMPT_MS = 11 * 60 * 60_000;

export const crawlIfStale = internalAction({
  args: {},
  handler: async (ctx): Promise<CrawlResult | { skipped: string }> => {
    const health = await ctx.runQuery(internal.crawlerQueries.getCrawlHealth, {});
    const now = Date.now();
    const lastSuccess = health?.lastSuccessAt ?? 0;
    const lastAttempt = health?.lastAttemptAt ?? 0;

    if (now - lastSuccess < FRESH_SUCCESS_MS) {
      return { skipped: "the last crawl produced fresh projects" };
    }
    if (now - lastAttempt < RECENT_ATTEMPT_MS) {
      return { skipped: "a crawl attempt already ran recently" };
    }

    return await performCrawl(ctx, "cron");
  },
});

/** Target of the `POST /crawl` HTTP route (token checked at the HTTP layer). */
export const crawlFromHttp = internalAction({
  args: {},
  handler: async (ctx): Promise<CrawlResult> => await performCrawl(ctx, "http"),
});

/**
 * Re-validates everything already stored: unreachable URLs are deleted and
 * cards with neither an og:image nor a stored capture get a landing-page
 * screenshot. Safe to re-run:
 * `npx convex run crawler:auditCrawledSites '{"secret":"..."}'`
 * or `node scripts/crawl.mjs --audit`
 */
export const auditCrawledSites = action({
  args: { secret: v.optional(v.string()) },
  handler: async (
    ctx,
    { secret },
  ): Promise<{
    checked: number;
    removed: string[];
    captured: string[];
    partial: boolean;
  }> => {
    await authorize(ctx, secret);

    const deadline = Date.now() + RUN_BUDGET_MS;
    const stored = await ctx.runQuery(internal.crawlerQueries.allCrawledSites, {});
    const knownKeys = new Set(stored.map((site) => canonicalUrl(site.url)));
    const droppedKeys = new Set<string>();
    const removed: string[] = [];
    const captured: string[] = [];
    let partial = false;

    // Screenshots are the slowest part of the audit (up to 45s each), so
    // they are capped and only attempted while there is budget left.
    let capturesLeft = 40;

    await mapWithConcurrency(stored, AUDIT_CONCURRENCY, async (site) => {
      if (Date.now() > deadline) {
        partial = true;
        return;
      }

      const siteKey = canonicalUrl(site.url);

      // Stored URL itself is a junk link (legal page, OAuth bounce, badge) —
      // these were published before the bad-target gate existed.
      const ownBadReason = badTargetReason(site.url);
      if (ownBadReason) {
        await ctx.runMutation(internal.crawlerQueries.deleteCrawledSite, { id: site._id });
        droppedKeys.add(siteKey);
        removed.push(`${site.url} (${ownBadReason})`);
        return;
      }

      const probe = await probeReachable(site.url);

      if (!probe.ok) {
        await ctx.runMutation(internal.crawlerQueries.deleteCrawledSite, { id: site._id });
        droppedKeys.add(siteKey);
        removed.push(`${site.url} (${probe.reason})`);
        return;
      }

      // Redirects/landing page is a junk target (e.g. terms-of-use, Google
      // sign-in error) — the stored card would send users somewhere useless.
      const landingBadReason =
        probe.finalUrl && probe.finalUrl.startsWith("http")
          ? badTargetReason(probe.finalUrl)
          : null;
      if (landingBadReason) {
        await ctx.runMutation(internal.crawlerQueries.deleteCrawledSite, { id: site._id });
        droppedKeys.add(siteKey);
        removed.push(`${site.url} (redirects to: ${landingBadReason})`);
        return;
      }

      // Same URL, different door: this row only redirects to a gallery we
      // already list, so it would render a duplicate card.
      const landingKey = probe.finalUrl ? canonicalUrl(probe.finalUrl) : siteKey;
      if (
        landingKey !== siteKey &&
        knownKeys.has(landingKey) &&
        !droppedKeys.has(landingKey)
      ) {
        await ctx.runMutation(internal.crawlerQueries.deleteCrawledSite, { id: site._id });
        droppedKeys.add(siteKey);
        removed.push(`${site.url} redirects to ${landingKey} (already listed)`);
        return;
      }

      if (site.image || site.imageStorageId) return;
      if (capturesLeft <= 0 || Date.now() > deadline - 90_000) return;
      capturesLeft -= 1;

      const storageId = await storeScreenshot(ctx, site.url, deadline);
      if (storageId) {
        await ctx.runMutation(internal.crawlerQueries.setCrawledImageStorage, {
          id: site._id,
          storageId,
        });
        captured.push(site.url);
      }
    });

    return { checked: stored.length, removed, captured, partial };
  },
});
