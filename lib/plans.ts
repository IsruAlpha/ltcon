/**
 * Land plan limits — the single source of truth for what each plan includes.
 * Convex enforces these server-side (convex/plans.ts); this copy is for
 * display (pricing, comparison, dashboards). Keep the numbers in sync.
 */

export type PlanId = "hobby" | "pro" | "scale";

export type PlanLimits = {
  /** Chat tokens per 30-day period. */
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
		tagline: "For personal projects",
		priceUsd: "$0",
		priceEtb: "0 Birr",
		tokens: 100_000,
		savedIdeas: 10,
		submissionsPerMonth: 1,
		spinsPerDay: 3,
		designGenerations: 2,
		earlyModelAccess: false,
		csvExport: false,
		teamSeats: 0,
		prioritySupport: false,
	},
	pro: {
		name: "Pro",
		tagline: "For professional use",
		priceUsd: "$9",
		priceEtb: "1,449 Birr",
		highlighted: true,
		tokens: 1_000_000,
		savedIdeas: 15,
		submissionsPerMonth: 5,
		spinsPerDay: 7,
		designGenerations: 6,
		earlyModelAccess: false,
		csvExport: false,
		teamSeats: 0,
		prioritySupport: true,
	},
	scale: {
		name: "Scale",
		tagline: "For high-volume apps",
		priceUsd: "$29",
		priceEtb: "4,669 Birr",
		tokens: 5_000_000,
		savedIdeas: Number.POSITIVE_INFINITY,
		submissionsPerMonth: 15,
		spinsPerDay: Number.POSITIVE_INFINITY,
		designGenerations: Number.POSITIVE_INFINITY,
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
