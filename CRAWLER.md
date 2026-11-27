# The crawler — how it works, what broke, and how to keep it alive

The `/dashboard/projects` grid is fed by three sources:

| Source | Where it comes from |
| --- | --- |
| Curated | `public/sites.json` (shipped with the app) |
| Submissions | approved rows in the `submissions` table |
| Crawled | rows in the `crawled_sites` table, written by the crawler |

Only the third one is automatic. This document is about that one.

---

## The November 2026 incident (Webclaw → Firecrawl)

**Symptom:** crawls stopped publishing again — the same failure pattern as
September, different cause: the Webclaw subscription lapsed a second time.

**Fix:** the provider was swapped for **Firecrawl** (`fc-…` key in
`FIRECRAWL_API_KEY`). The scraper interface did not change — only the paid
backend behind it did, so the fallback pipeline, health tracking and dashboards
all kept working.

**Firecrawl specifics worth knowing**

- The plan allows **~11 requests/minute**, so the crawler paces itself with a
  rolling one-minute window (10 calls/min) instead of burning the limit.
- A `429` is treated as *transient*: that one page falls back to the built-in
  scraper, and the provider stays enabled for the rest of the run.
- A `403` for a single site ("we do not support this site") is also per-page —
  only account-level failures (`401`, `402`, terms/subscription `403`) disable
  the provider for the run.
- Phase 1 (discovery) yields 3 minutes before the run deadline so phase 2
  (publishing) always gets its share of the budget — rate-limit waits can no
  longer starve the part of the run that actually writes cards.

---

## The earlier September→October 2026 incident (why the grid stopped growing)

**Symptom:** for ~3 weeks the grid did not change, and every crawl run
reported ~74 failures with the same message.

**Root cause:** the Webclaw API key's subscription was no longer active. The
API answers every request with:

```
HTTP 402 — "An active subscription is required to use the managed API.
Subscribe at webclaw.io/pricing to activate access."
```

The old crawler used Webclaw for *every* page fetch and treated a failed
fetch as "this one page didn't work". It happily walked through all 74 seed
galleries, collected 0 candidate links, published 0 sites — and then recorded
the run as **`status: "success"`**. The dashboard showed a green badge, so
nobody was told. Two weeks of silently doing nothing.

**Contributing cause:** every run scraped all ~74 seeds *and* ~30 candidates
(~100 paid calls/day). That burned through the account's daily credits on
Nov 7–8 ("credits credit limit reached"), and the account lapsed shortly
after. The crawler was both burning money and delivering nothing.

**Secondary risks that were also fixed**

- Results were saved **once, at the very end** of the run. The Nov 6 run took
  451s of the 600s Convex action limit — one slow page away from the run
  being killed with everything thrown away.
- The grid only ever showed the **100 newest** crawled sites, out of 290
  stored.
- The same site was published repeatedly under different `?utm_*` URLs.

---

## How it works now

```
cron (03:00 UTC, plus a self-healing retry every 12h)
  └─ crawler:crawlScheduled / crawler:crawlIfStale
       ├─ Phase 1 — read the seed galleries, collect the sites they link to
       │    └─ Firecrawl API ─┐
       │                      ├─ provider down? → built-in scraper (free)
       │       built-in ─────┘
       ├─ Phase 2 — probe + read each candidate, build a card
       ├─ save every 5 sites (so a killed run keeps its work)
       └─ record the run + update the health row
```

### Two scrapers, one interface

`convex/crawlerFallback.ts` is a dependency-free scraper built on `fetch`:
it pulls the HTML, extracts outbound links, and reads `og:`/`twitter:` meta
tags for title, description and preview image. It needs no API key and costs
nothing but an HTTP request.

The crawler uses Firecrawl when it is healthy and silently switches to the
built-in scraper when it is not. **A dead or unpaid provider can no longer
stop the grid from growing.**

When Firecrawl *is* working, the run stays inside a request budget: it visits
30 rotating seeds per day (all seeds are covered every couple of days)
instead of all 74 every day, paced at ≤10 requests/minute.

### Failure handling

- Account-level provider errors (`401`, `402`, terms/subscription `403`)
  disable the provider **for the rest of the run** — it does not keep firing
  70 requests at an API that will refuse every one of them.
- Transient errors (`429`, per-site `403`, timeouts) fall back **for that page
  only**; the provider stays enabled.
- A run that publishes **zero** sites is recorded as `status: "error"`, never
  `"success"`.
- Phase 1 stops 3 minutes before the run deadline so publishing always runs.
  Everything found so far is already saved in batches of 5.
- `crawl_health` (a single row) tracks the last attempt, the last success and
  how many runs have failed in a row.

### What you see when it breaks

| Where | What |
| --- | --- |
| Admin → Crawler | Red banner: "Crawler is not producing projects — N runs in a row failed", plus the provider status and the last successful crawl |
| Admin → Crawler | Amber banner when only the paid provider is unhappy (the built-in scraper is covering) |
| `/dashboard/projects` | A quiet notice for users while the crawler is down |
| `GET /crawl/status` (token guarded) | `health` + `lastRun` + `recentRuns` as JSON |

---

## Runbook

**Run a crawl now**

```bash
node scripts/crawl.mjs
```

**Re-validate everything already stored** (drops dead links, removes
duplicates, captures missing card images)

```bash
node scripts/crawl.mjs --audit
```

**Check the status without the dashboard**

```bash
curl -H "X-Crawl-Token: $CRAWL_SECRET" \
  "https://<CONVEX_SITE_URL>/crawl/status"
```

**If the provider banner shows up**

1. Check the Firecrawl dashboard (firecrawl.dev) for credits/plan status and
   replace the key if needed (`npx convex env set FIRECRAWL_API_KEY fc_...`).
2. The crawler keeps working on the built-in scraper in the meantime — no
   action needed for the grid to keep growing.
3. Re-run `node scripts/crawl.mjs` to confirm the provider is back: the run
   reports `"mode": "firecrawl"` instead of `"mode": "fallback"`.

**Environment variables**

| Variable | Where | Why |
| --- | --- | --- |
| `FIRECRAWL_API_KEY` | Convex env (`npx convex env set FIRECRAWL_API_KEY fc_...`) | The paid scraper. Optional — without it the built-in scraper is used. |
| `CRAWL_SECRET` | Convex env | Shared secret for `POST /crawl` and the CLI. Set it explicitly: the default falls back to the Firecrawl key, so rotating that key silently breaks the endpoint. |
| `SCREENSHOTONE_ACCESS_KEY` | Convex env | Optional. Used only to capture a landing-page screenshot for cards that have no `og:image`. |

```bash
npx convex env set CRAWL_SECRET "$(openssl rand -hex 24)"
```

---

## Tuning

All of these live at the top of `convex/crawler.ts`:

| Constant | Default | Meaning |
| --- | --- | --- |
| `MAX_SEEDS_PER_RUN` | 30 | Seeds visited per run **while the paid provider is active** (request budget). With the built-in scraper every seed is visited. |
| `MAX_CANDIDATES_PER_RUN` | 30 | Candidate sites probed and published per run. |
| `MAX_SITES_PER_RUN` | 25 | Cards published per run. |
| `MAX_DETAIL_HOPS_PER_SEED` | 2 | Gallery detail pages followed per seed (many galleries link to their own detail page, which links out to the site). |
| `RUN_BUDGET_MS` | 8 min | Hard stop, well inside Convex' 10-minute action limit. |
| `SAVE_BATCH_SIZE` | 5 | Sites saved per write — a killed run keeps its work. |
