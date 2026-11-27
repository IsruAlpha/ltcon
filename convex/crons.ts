import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Fresh scrape once daily at 3 AM — off-peak hours, fresh content by morning.
// Verified to run on the dev deployment too (probe: a 1-minute interval cron
// fired on schedule).
crons.cron(
  "firecrawl crawl",
  "0 3 * * *",
  internal.crawler.crawlScheduled,
  {},
);

// Self-healing retry. Runs every 12 hours, but only fires a crawl when the
// last successful one is stale (>20h). A pipeline that broke — expired
// provider, network outage, a gallery that changed shape — therefore recovers
// on its own instead of silently publishing nothing until the next night.
crons.cron(
  "firecrawl crawl retry",
  "0 */12 * * *",
  internal.crawler.crawlIfStale,
  {},
);

export default crons;
