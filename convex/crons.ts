import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Fresh Webclaw scrape once daily at 3 AM — off-peak hours, fresh content
// by morning. Verified to run on the dev deployment too (probe: a 1-minute
// interval cron fired on schedule).
crons.cron(
  "webclaw crawl",
  "0 3 * * *",
  internal.crawler.crawlScheduled,
  {},
);

export default crons;
