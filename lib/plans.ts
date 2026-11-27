/**
 * Land plan limits — the single source of truth for what each plan includes.
 * Convex enforces these server-side (convex/plans.ts); this copy is for
 * display (pricing, comparison, dashboards). Keep the numbers in sync.
 */

export type PlanId = "hobby" | "pro" | "scale";

export type PlanLimits = {
  /** Platform AI tokens per 30-day period (chat and Launch Kit). */
  tokens: number;
  /** Saved ideas (bookmarks). `Infinity` = unlimited. */
  savedIdeas: number;
  /** Project submissions per calendar month. */
  submissionsPerMonth: number;
  /** Slot-machine spins per day. `Infinity` = unlimited. */
  spinsPerDay: number;
  /** Launch Kit `design.md` documents per 30-day period. `Infinity` = unlimited. */
  designGenerations: number;
  /** Try new AI models before Hobby does. */
  earlyModelAccess: boolean;
  /** Download saved ideas as a CSV file. */
  csvExport: boolean;
  /** Extra people who can share the account. */
  teamSeats: number;
  /** Faster, prioritized replies through the contact form. */
  prioritySupport: boolean;
};

export const PLANS: Record<
	PlanId,
	{
		name: string;
		tagline: string;
		priceUsd: string;
		priceEtb: string;
		highlighted?: boolean;
	} & PlanLimits
> = {
	hobby: {
		name: "Hobby",
		tagline: "Free, with your own AI key",
		priceUsd: "$0",
		priceEtb: "0 Birr",
		// A small platform trial so people can see what Land does. Bring your
		// own key for unlimited chat/generation on your provider.
		tokens: 5_000,
		savedIdeas: 15,
		submissionsPerMonth: 2,
		spinsPerDay: 5,
		// Platform design.md generation is Pro/Scale only; the library is free.
		designGenerations: 0,
		earlyModelAccess: false,
		csvExport: false,
		teamSeats: 0,
		prioritySupport: false,
	},
	pro: {
		name: "Pro",
		tagline: "For builders who want more",
		priceUsd: "$4",
		priceEtb: "649 Birr",
		highlighted: true,
		tokens: 10_000,
		savedIdeas: 50,
		submissionsPerMonth: 10,
		spinsPerDay: 15,
		designGenerations: 3,
		earlyModelAccess: false,
		csvExport: true,
		teamSeats: 0,
		prioritySupport: true,
	},
	scale: {
		name: "Scale",
		tagline: "For teams and power users",
		priceUsd: "$9",
		priceEtb: "1,449 Birr",
		tokens: 60_000,
		savedIdeas: Number.POSITIVE_INFINITY,
		submissionsPerMonth: 30,
		spinsPerDay: Number.POSITIVE_INFINITY,
		designGenerations: 10,
		earlyModelAccess: true,
		csvExport: true,
		teamSeats: 3,
		prioritySupport: true,
	},
};

export const PLAN_IDS = Object.keys(PLANS) as PlanId[];

export function isUnlimited(value: number) {
	return !Number.isFinite(value);
}

/** "100,000 tokens", "Unlimited" */
export function formatCount(value: number, unit: string) {
	return isUnlimited(value) ? `Unlimited ${unit}` : `${value.toLocaleString()} ${unit}`;
}
