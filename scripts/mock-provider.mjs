/**
 * A tiny OpenAI-compatible mock provider.
 *
 * It lets the Launch Kit and chat flows be exercised end to end — auth,
 * plan limits, generation, storage — without spending real provider credit.
 * Point the app at it with:
 *
 *   AI_BASE_URL=http://localhost:3200/v1 AI_API_KEY=mock AI_MODEL=mock-model
 */
import { createServer } from "node:http";

const DESIGN_DOC = `# Mockstack — Design System
> A placeholder design system produced by the mock provider.

**Theme:** light

## Tokens — Colors

| Name | Value | Token | Role |
|------|-------|-------|------|
| Canvas | \`#fafafa\` | \`--color-canvas\` | Page canvas |
| Ink | \`#171717\` | \`--color-ink\` | Primary text |

## Tokens — Typography

### Inter — Primary typeface \`--font-inter\`

### Type Scale

| Role | Family | Weight | Size | Token |
|------|--------|--------|------|-------|
| body | Inter | 400 | 16px | \`--text-body\` |

## Components

### Primary Button
**Role:** Primary action

Background \`#171717\`, text \`#ffffff\`, 6px radius, 12px horizontal padding.

## Do's and Don'ts

### Do

- Use hairline borders.

### Don't

- Use decorative colour.

## Surfaces

## Elevation

## Imagery

## Layout

## Agent Prompt Guide

**Quick Color Reference**
- text: \`#171717\`
- background: \`#fafafa\`

## Similar Brands

- **Vercel** — shared monochrome discipline.

## Quick Start

### CSS Custom Properties

\`\`\`css
:root {
  --color-canvas: #fafafa;
  --color-ink: #171717;
}
\`\`\`

### Tailwind v4

\`\`\`css
@import "tailwindcss";
\`\`\`
`;

const server = createServer((req, res) => {
  if (req.method !== "POST") {
    res.writeHead(405).end();
    return;
  }

  let body = "";
  req.on("data", (chunk) => (body += chunk));
  req.on("end", () => {
    let payload = {};
    try {
      payload = JSON.parse(body || "{}");
    } catch {}

    const prompt = (payload.messages ?? [])
      .map((m) => (typeof m.content === "string" ? m.content : ""))
      .join("\n");
    const wantsJson =
      prompt.includes("AVAILABLE STYLES") && /"style"\s*:/.test(prompt);

    // Set MOCK_FAIL=1 to simulate a provider failure on the write step, so
    // the refund path can be exercised.
    if (process.env.MOCK_FAIL && !wantsJson) {
      res.writeHead(500, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: { message: "Simulated provider failure" } }));
      console.log("[mock] failing the generation on purpose");
      return;
    }
    console.log(
      `[mock] model=${payload.model} messages=${payload.messages?.length ?? 0} wantsJson=${wantsJson}`,
    );
    console.log(
      `[mock] prompt head: ${prompt.slice(0, 160).replace(/\n/g, "\\n")}`,
    );
    console.log(
      `[mock] user head: ${JSON.stringify(payload.messages?.[1]?.content ?? "").slice(0, 200)}`,
    );
    const content = wantsJson
      ? JSON.stringify({
          style: "vercel",
          reason: "Mock provider always picks Vercel.",
        })
      : DESIGN_DOC;

    res.writeHead(200, { "content-type": "application/json" });
    res.end(
      JSON.stringify({
        id: "mock-1",
        object: "chat.completion",
        created: Math.floor(Date.now() / 1000),
        model: payload.model ?? "mock-model",
        choices: [
          {
            index: 0,
            message: { role: "assistant", content },
            finish_reason: "stop",
          },
        ],
        usage: {
          prompt_tokens: 900,
          completion_tokens: 1200,
          total_tokens: 2100,
        },
      }),
    );
  });
});

server.listen(3200, () => {
  console.log("mock provider listening on http://localhost:3200/v1");
});
