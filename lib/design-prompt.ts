/**
 * Prompt construction for the Launch Kit `design.md` generator.
 *
 * Server-side only — it is imported by `app/api/launch-kit/route.ts`.
 *
 * The style catalogue lives in `design-styles.ts` and is passed in, so this
 * module stays dependency-free and can be exercised directly by the smoke
 * test in `scripts/launch-kit-smoke.mjs`.
 */

/** The slice of a style catalogue this module needs. */
export type PromptStyle = {
  id: string;
  name: string;
  mood: string;
  theme: string;
  bestFor: string;
  summary: string;
};

/**
 * The skeleton every generated document follows. It mirrors the structure of
 * the reference documents so an agent handed the output can build without
 * asking follow-up questions.
 */
const DOCUMENT_SKELETON = `# {Product Name} — Design System
> {one line: what this product is and who it is for}

**Theme:** {light | dark}
**Aesthetic reference:** {style name} — {one line on what was borrowed}

## Tokens — Colors

| Name | Value | Token | Role |
|------|-------|-------|------|

## Tokens — Typography

### {Font} — {role, weights, sizes, tracking, OpenType features}

### Type Scale

| Role | Family | Weight | Size | Line Height | Letter Spacing | Token |
|------|--------|--------|------|-------------|----------------|-------|

## Tokens — Spacing & Shapes

**Density:** {compact | comfortable | airy}

### Spacing Scale

| Name | Value | Token |
|------|-------|-------|

### Border Radius

| Element | Value |
|---------|-------|

### Shadows

| Name | Value | Token |
|------|-------|-------|

### Layout

- **Page max-width:** {px}
- **Section gap:** {px}
- **Card padding:** {px}
- **Element gap:** {px}

## Components

### {Component name}
**Role:** {what it is for}

{concrete spec: colours, type, radius, padding, states}

## Do's and Don'ts

### Do

- {directive}

### Don't

- {directive}

## Surfaces

## Elevation

## Imagery

## Layout

## Agent Prompt Guide

**Quick Color Reference**
- text: {hex}
- background: {hex}
- card surface: {hex}
- border: {hex}
- accent (links/emphasis): {hex}
- primary action: {hex}

**Example Component Prompts**

1. *{component}*: {fully specified prompt an agent can paste}

## Similar Brands

- **{Brand}** — {why it is a comparable, one line}

## Quick Start

### CSS Custom Properties

\`\`\`css
:root {
  /* Colors */
}
\`\`\`

### Tailwind v4

\`\`\`css
@import "tailwindcss";

@theme {
  /* Color tokens */
  /* Font families */
}
\`\`\`
`;

export const PICK_STYLE_SYSTEM = `You are a senior product designer who ships marketing sites and product UI for software companies.

You will be given a product idea and a shortlist of established visual styles. Your job is to choose the ONE style whose aesthetic best fits that specific product and its audience, then answer with JSON only.

Judge the fit on:
- the audience (technical power users vs. general consumers vs. teams vs. creators)
- the product category and how it will be used
- how much visual noise the product can afford
- whether the style's density, contrast and typography suit the screens it will live on

Pick exactly one. Do not invent a blend. If two styles are close, pick the one whose tone fits the audience better, not the one that is prettier.

Answer with this JSON shape and nothing else:
{"style": "<one of the ids given>", "reason": "<one sentence, max 20 words>"}`;

/** The compact style shortlist used by the picker. */
export function buildPickerPrompt(idea: string, styles: PromptStyle[]) {
	const options = styles
		.map(
			(style) =>
				`- ${style.id} (${style.name}) — ${style.theme} theme, ${style.mood.toLowerCase()}. ${style.summary} Best for: ${style.bestFor}`,
		)
		.join("\n\n");

	return `PRODUCT IDEA
${idea}

AVAILABLE STYLES
${options}

Pick the single best-fit style for this product and audience.`;
}

export const DESIGN_SYSTEM = `You are a senior product designer who writes design systems that coding agents can execute without guessing. You write precise, opinionated, buildable design documents.

You will receive:
1. A PRODUCT IDEA — the thing being built and who it is for.
2. A STYLE REFERENCE — a complete design system from a famous product. It is your AESTHETIC DNA, not your content.

Your job: produce a \`design.md\` for the PRODUCT IDEA that an agent can hand straight to a coding agent and get a pixel-faithful first version.

HOW TO USE THE REFERENCE
- Copy the reference's *discipline*: its typographic attitude, density, spacing rhythm, radius language, border weight, contrast strategy, how it names tokens, how it writes component specs.
- Replace the reference's *content*: every colour, font, size, radius and component must be re-derived for THIS product and THIS audience.
- Never copy the reference brand's palette verbatim, and never mention the reference brand inside the document. The document must read as if it were designed for this product from day one.
- Keep the reference's document structure and level of specificity. If the reference has a section, produce an equivalent section.

RULES FOR THE OUTPUT
- Output the markdown document and NOTHING else. No preamble, no closing note, no wrapping code fence.
- Name colour tokens after the product's own world, not after the reference (e.g. "Ink", "Signal", "Paper") — evocative and specific, lowercase-kebab CSS variable names.
- Use real, real-world hex values. Every colour must be a valid hex.
- Choose fonts that genuinely exist and are obtainable (Inter, Geist, IBM Plex Sans, Söhne, Space Grotesk, Instrument Sans, Manrope, JetBrains Mono, IBM Plex Mono, Geist Mono, Söhne Mono). Always name a concrete fallback stack.
- Give real numbers everywhere: sizes, weights, line heights, letter spacing in px, radii, padding, gaps, max-widths. No "around", no "approx".
- Every component spec must be implementable as written: state the background, text colour, radius, padding, type treatment, and the hover/focus/disabled behaviour.
- The Type Scale table must cover the roles this product actually needs (hero, section heading, card title, body, label, caption, code).
- The Agent Prompt Guide must contain concrete, paste-ready component prompts with exact values — that is the part an agent copies verbatim.
- The CSS Custom Properties block must be valid CSS with the real values from the tables above it. The Tailwind v4 block must use \`@theme\` with matching token names.
- Length: aim for a thorough document (roughly 400-700 lines). Dense and specific beats short and generic.
- Do not invent features the product does not have. Design the system for the idea you were given.`;

export function buildDesignPrompt(
	idea: string,
	style: PromptStyle,
	reference: string,
) {
	return `PRODUCT IDEA
${idea}

STYLE REFERENCE (aesthetic DNA for ${style.name} — ${style.mood})
${reference}

DOCUMENT SKELETON (follow this structure exactly, fill it in)
${DOCUMENT_SKELETON}

Write the design.md for this product now.`;
}
