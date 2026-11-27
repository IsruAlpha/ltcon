/**
 * Smoke test for the Launch Kit generation pipeline.
 *
 * Runs the two model calls the real route makes — pick a style, then write
 * the document — using the same provider, reference budget and output cap,
 * without touching Convex or the plan limits.
 *
 *   node --experimental-strip-types scripts/launch-kit-smoke.mjs
 *
 * Set IDEA="Build a landing page for food bloggers" to try a different
 * prompt, and STYLE=linear to skip the picker and force a style.
 */
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { generateText } from "ai";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { DESIGN_STYLES } from "../lib/design-styles.ts";
import {
  buildDesignPrompt,
  buildPickerPrompt,
  DESIGN_SYSTEM,
  PICK_STYLE_SYSTEM,
} from "../lib/design-prompt.ts";

const env = await readFile(".env.local", "utf8");
for (const line of env.split("\n")) {
  const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (match) process.env[match[1]] ??= match[2].trim();
}

const baseURL = process.env.AI_BASE_URL || "https://api.groq.com/openai/v1";
const isGroq = baseURL.includes("groq.com");
const client = createOpenAICompatible({
  name: "ai",
  baseURL,
  apiKey: process.env.AI_API_KEY,
});
const modelName = process.env.AI_MODEL || "openai/gpt-oss-120b";
const reasoningOptions = isGroq ? { ai: { reasoningEffort: "low" } } : undefined;
const maxOutputTokens = isGroq ? 6_000 : 32_000;
const maxReferenceChars = 5_000;

console.log("model:", modelName);
console.log("max output tokens:", maxOutputTokens);

const idea = process.env.IDEA || "Build a SaaS platform for indie hackers.";

function compactReference(text) {
  if (text.length <= maxReferenceChars) return text;
  const slice = text.slice(0, maxReferenceChars);
  const cut = slice.lastIndexOf("\n## ");
  const kept = cut > 0 ? slice.slice(0, cut) : slice;
  return `${kept.trimEnd()}\n\n[Reference truncated to stay within the provider's request limit.]`;
}

// 1. Style pick
let style = process.env.STYLE || null;
let reason = "";

if (!style) {
  const prompt = buildPickerPrompt(idea, DESIGN_STYLES);
  console.log("picker prompt chars:", prompt.length);
  const pick = await generateText({
    model: client(modelName),
    system: PICK_STYLE_SYSTEM,
    prompt,
    maxOutputTokens: 200,
    providerOptions: reasoningOptions,
  });
  console.log("\n=== PICK ===");
  console.log(pick.text);
  console.log("usage:", JSON.stringify(pick.usage));

  try {
    const parsed = JSON.parse(
      pick.text.replace(/^```(?:json)?\s*/i, "").replace(/```$/, "").trim(),
    );
    if (DESIGN_STYLES.some((s) => s.id === parsed.style)) {
      style = parsed.style;
      reason = parsed.reason ?? "";
    }
  } catch {
    // fall through to the default
  }
}

if (!style) style = "vercel";
console.log("chosen style:", style);
console.log("reason:", reason);

const chosen = DESIGN_STYLES.find((s) => s.id === style);
const reference = compactReference(
  await readFile(path.join(process.cwd(), "design-references", chosen.referenceFile), "utf8"),
);
console.log("reference chars:", reference.length);

// 2. Generation
const started = Date.now();
const generated = await generateText({
  model: client(modelName),
  system: DESIGN_SYSTEM,
  prompt: buildDesignPrompt(idea, chosen, reference),
  maxOutputTokens,
  providerOptions: reasoningOptions,
});
console.log("\n=== GENERATION ===");
console.log("seconds:", ((Date.now() - started) / 1000).toFixed(1));
console.log("usage:", JSON.stringify(generated.usage));
console.log("chars:", generated.text.length);

const out = generated.text
  .replace(/^```[a-zA-Z0-9_-]*\s*\n/, "")
  .replace(/\n?```$/, "");
console.log("lines:", out.split("\n").length);

console.log("\n--- headings ---");
console.log(
  out
    .split("\n")
    .filter((line) => /^#{1,3}\s/.test(line))
    .join("\n"),
);

await writeFile("launch-kit-sample.md", out, "utf8");
console.log("\nwrote launch-kit-sample.md");
