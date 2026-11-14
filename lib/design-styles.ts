/**
 * The design styles Land can build a `design.md` from.
 *
 * Each style is backed by a full reference document in `design-references/`
 * that the generator reads to learn the typography, spacing, radius and
 * component rules of that aesthetic. The `summary` field is a compact
 * digest that goes into the style-picking prompt, so the model can choose
 * a style without paying for five full references on every request.
 */

export type DesignStyleId = "vercel" | "cursor" | "linear" | "supabase" | "resend";

export type DesignStyle = {
	id: DesignStyleId;
	/** Display name, e.g. "Vercel". */
	name: string;
	/** One-line mood, used as the badge label. */
	mood: string;
	/** Light or dark canvas. */
	theme: "light" | "dark";
	/** The kinds of product this aesthetic flatters most. */
	bestFor: string;
	/** Compact digest handed to the style-picking model. */
	summary: string;
	/** File name inside `design-references/`. */
	referenceFile: string;
};

export const DESIGN_STYLES: DesignStyle[] = [
	{
		id: "vercel",
		name: "Vercel",
		mood: "Monochrome precision",
		theme: "light",
		bestFor:
			"Developer platforms, deployment tools, APIs, infrastructure products and anything that should feel engineered rather than decorated.",
		summary:
			"Light near-white canvas (#fafafa), pure black typography, hairline 1px borders and no decorative colour except a single spectrum gradient. Geist Sans for display (weight 400-450, -0.06em tracking) plus Geist Mono for labels and code. Compact 4px grid, 6px card radius, 9999px pills. Surfaces stack tonally (#fafafa -> #ebebeb -> #171717) instead of using shadow. Confident, spacious, engineering-notebook tone.",
		referenceFile: "vercel.md",
	},
	{
		id: "cursor",
		name: "Cursor",
		mood: "Warm editorial minimalism",
		theme: "light",
		bestFor:
			"AI tooling, editors, creative software and products aimed at people who live in their keyboard.",
		summary:
			"Warm parchment canvas (#f7f7f4) with bone surfaces (#f2f1ed) and hairline warm-grey borders. CursorGothic carries the whole UI with weight-400 headlines that never bold (tracking tightens to -0.03em at 72px), EB Garamond adds editorial serif texture for prose, berkeleyMono handles code and metadata. Sharp 4px radius, soft warm shadows, one amber accent (#f54e00) for links and emphasis. Dark product surfaces sit against the paper canvas.",
		referenceFile: "cursor.md",
	},
	{
		id: "linear",
		name: "Linear",
		mood: "Midnight precision",
		theme: "dark",
		bestFor:
			"Issue trackers, project tools, dashboards, B2B workflow software and dense power-user interfaces.",
		summary:
			"Dark-first system built on near-black surfaces (#08090a canvas, #0f1011 cards, #161718 panels) with a neutral grey text ladder up to pure white. One electric Acid Lime accent (#e4f222) reserved for primary actions and active nav, with muted green, coral and teal as supporting accents. Inter Variable for UI, Berkeley Mono for issue IDs and shortcuts. Tight radius, hairline borders, very low contrast surfaces, dense information architecture.",
		referenceFile: "linear.md",
	},
	{
		id: "supabase",
		name: "Supabase",
		mood: "Phosphor-lit developer platform",
		theme: "dark",
		bestFor:
			"Databases, auth, backend-as-a-service, developer platforms and open-source-adjacent products.",
		summary:
			"Deep near-black canvas (#121212) with layered greys (#242424, #2e2e2e, #393939) and a single chromatic green pulse: Phosphor Green (#3ecf8e) for accents, Mint Pulse (#00c573) for links, Forest Depth (#1f4b37) for green CTA hover, Midnight Emerald (#006239) for deep brand washes. Circular geometric sans for all UI, Source Code Pro for code. Generous pill buttons (9999px), soft rounded cards, developer-friendly and slightly friendly rather than clinical.",
		referenceFile: "supabase.md",
	},
	{
		id: "resend",
		name: "Resend",
		mood: "Black velvet with violet neon",
		theme: "dark",
		bestFor:
			"Email and messaging infrastructure, developer APIs, documentation-heavy products and marketing sites for technical audiences.",
		summary:
			"Pure black canvas (#000000) with graphite hairline borders (#292d30) and a four-tier grey text ladder. Iris Violet gradient accents carry links, badges and icon containers, with a blue action colour for filled CTAs and green/red status text. Inter for body and UI, Commit Mono for code and API labels, aBC Favorit for tight-tracked display headlines and an editorial serif for the hero. Heavy code presence, sharp 4-8px radius, terminal-window motifs.",
		referenceFile: "resend.md",
	},
];

export const DESIGN_STYLE_IDS = DESIGN_STYLES.map((style) => style.id);

export function getDesignStyle(id: string | null | undefined): DesignStyle | null {
	if (!id) return null;
	return DESIGN_STYLES.find((style) => style.id === id) ?? null;
}

export function isDesignStyleId(id: unknown): id is DesignStyleId {
	return typeof id === "string" && (DESIGN_STYLE_IDS as string[]).includes(id);
}
