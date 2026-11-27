/**
 * Runs the crawler from the command line and prints a readable summary.
 *
 * Usage:
 *   node scripts/crawl.mjs            # crawl now
 *   node scripts/crawl.mjs --audit    # re-validate everything already stored
 *
 * The shared secret is read from `CRAWL_SECRET` (or `FIRECRAWL_API_KEY`) in
 * `.env.local`, so it never has to be typed out or leaked into a shell
 * history.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function parseEnvFile(contents) {
  const out = {};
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

function readSecret() {
  const fromEnv =
    process.env.CRAWL_SECRET ||
    process.env.FIRECRAWL_API_KEY ||
    process.env.WEBCLAW_API_KEY;
  if (fromEnv) return fromEnv;
  try {
    const file = parseEnvFile(readFileSync(join(root, ".env.local"), "utf-8"));
    return file.CRAWL_SECRET || file.FIRECRAWL_API_KEY || file.WEBCLAW_API_KEY;
  } catch {
    return undefined;
  }
}

const audit = process.argv.includes("--audit");
const secret = readSecret();
const fn = audit ? "crawler:auditCrawledSites" : "crawler:runCrawl";
const args = { ...(secret ? { secret } : {}) };

const cli = join(root, "node_modules", "convex", "bin", "main.js");
const result = spawnSync(process.execPath, [cli, "run", fn, JSON.stringify(args)], {
  cwd: root,
  stdio: "inherit",
});

process.exit(result.status ?? 1);
