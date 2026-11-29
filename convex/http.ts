import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import type { ActionCtx } from "./_generated/server";
import { authComponent, createAuth } from "./auth";
import { internal } from "./_generated/api";
import { polar } from "./polar";
import { syncLandPlan } from "./polarEvents";

const http = httpRouter();

authComponent.registerRoutes(http, createAuth, {
  cors: {
    allowedOrigins: [
      process.env.SITE_URL,
      process.env.NEXT_PUBLIC_SITE_URL,
      process.env.NEXT_PUBLIC_APP_URL,
      "https://useland.space",
      "https://www.useland.space",
      "http://localhost:3000",
    ].filter((origin): origin is string => Boolean(origin)),
  },
});

// ─── Crawler endpoints ───────────────────────────────────────────────────────

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/**
 * Shared token for machine-to-machine calls: `CRAWL_SECRET` when set,
 * otherwise the Firecrawl API key (so no extra env var is required).
 */
function expectedSecret(): string {
  return (
    process.env.CRAWL_SECRET?.trim() ||
    process.env.FIRECRAWL_API_KEY?.trim() ||
    process.env.WEBCLAW_API_KEY?.trim() ||
    ""
  ).trim();
}

/** Accepts `Authorization: Bearer <token>`, `X-Crawl-Token: <token>` or `?token=`. */
function isAuthorized(req: Request): boolean {
  const expected = expectedSecret();
  if (!expected) return false;
  const authHeader = req.headers.get("authorization") ?? "";
  const bearer = /^bearer\s+/i.test(authHeader)
    ? authHeader.replace(/^bearer\s+/i, "").trim()
    : "";
  const headerToken = (req.headers.get("x-crawl-token") ?? "").trim();
  const queryToken = (new URL(req.url).searchParams.get("token") ?? "").trim();

  const provided = bearer || headerToken || queryToken;
  return provided.length > 0 && provided === expected;
}

http.route({
  path: "/crawl",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    if (!isAuthorized(req)) {
      return jsonResponse({ ok: false, error: "unauthorized" }, 401);
    }

    try {
      const result = await ctx.runAction(internal.crawler.crawlFromHttp, {});
      return jsonResponse({ ok: true, ...result });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return jsonResponse({ ok: false, error: message }, 500);
    }
  }),
});

http.route({
  path: "/crawl/status",
  method: "GET",
  handler: httpAction(async (ctx, req) => {
    if (!isAuthorized(req)) {
      return jsonResponse({ ok: false, error: "unauthorized" }, 401);
    }

    const status = await ctx.runQuery(
      internal.crawlerQueries.crawlStatusInternal,
      {},
    );
    return jsonResponse({ ok: true, ...status });
  }),
});

// ─── Polar.sh ─────────────────────────────────────────────────────────────────

/**
 * The Polar component's webhook handler. It verifies the signature, keeps its
 * own product/subscription tables in sync, and then we mirror the state into
 * Land's plan table so token limits match what the user paid for.
 *
 * Endpoint: https://<CONVEX_SITE_URL>/polar/events
 */
polar.registerRoutes(http, {
  events: {
    "subscription.created": async (ctx, event) => {
      await syncLandPlan(ctx as unknown as ActionCtx, event.data);
    },
    "subscription.updated": async (ctx, event) => {
      await syncLandPlan(ctx as unknown as ActionCtx, event.data);
    },
    "subscription.canceled": async (ctx, event) => {
      await syncLandPlan(ctx as unknown as ActionCtx, event.data);
    },
    "subscription.uncanceled": async (ctx, event) => {
      await syncLandPlan(ctx as unknown as ActionCtx, event.data);
    },
    "subscription.revoked": async (ctx, event) => {
      await syncLandPlan(ctx as unknown as ActionCtx, event.data);
    },
  },
});

export default http;
