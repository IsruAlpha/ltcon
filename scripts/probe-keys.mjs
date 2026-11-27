import { readFile } from "node:fs/promises";

const raw = await readFile(".env.local", "utf8");
const env = {};
for (const line of raw.split(/\r?\n/)) {
  const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (match) env[match[1]] = match[2].trim();
}

async function probe(name, url, key, model, headers = {}) {
  if (!key) return console.log(`${name}: NO KEY`);
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}`, ...headers },
    body: JSON.stringify({ model, messages: [{ role: "user", content: "say ok" }], max_tokens: 10 }),
  });
  console.log(`${name}: ${res.status} ${(await res.text()).slice(0, 200).replace(/\n/g, " ")}`);
}

await probe(
  "cleanapis",
  "https://cleanapis.com/v1/chat/completions",
  env.CLEANAPIS_API_KEY,
  env.CLEANAPIS_MODEL || "gemini-3.7-flash",
);
await probe(
  "openrouter",
  "https://openrouter.ai/api/v1/chat/completions",
  env.OPENROUTER_API_KEY,
  "google/gemini-2.0-flash-exp:free",
);

// The crawler provider (Firecrawl) — a minimal scrape verifies the key works.
if (env.FIRECRAWL_API_KEY) {
  try {
    const res = await fetch("https://api.firecrawl.dev/v2/scrape", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${env.FIRECRAWL_API_KEY}`,
      },
      body: JSON.stringify({ url: "https://example.com", formats: ["markdown"] }),
    });
    console.log(`firecrawl: ${res.status} ${(await res.text()).slice(0, 160).replace(/\n/g, " ")}`);
  } catch (e) {
    console.log(`firecrawl err: ${e.message}`);
  }
}
