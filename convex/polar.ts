import { Polar } from "@convex-dev/polar";
import { components } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import type { ActionCtx, MutationCtx, QueryCtx } from "./_generated/server";
import { query } from "./_generated/server";
import { authComponent } from "./auth";

/** Any context the component may call `getUserInfo` with. */
type AnyCtx = QueryCtx | MutationCtx | ActionCtx;

/**
 * Land plans that can be bought with a card.
 * The Birr (ETB) plans are handled separately — see components/etb-payment-dialog.tsx.
 */
export type PaidPlan = "pro" | "scale";

/**
 * Polar product ids for each paid plan.
 *
 * Configure them with:
 *   npx convex env set POLAR_PRO_PRODUCT_ID   <polar product id>
 *   npx convex env set POLAR_SCALE_PRODUCT_ID <polar product id>
 */
function configuredProducts(): Record<string, string> {
  const products: Record<string, string> = {};
  const pro = process.env.POLAR_PRO_PRODUCT_ID?.trim();
  const scale = process.env.POLAR_SCALE_PRODUCT_ID?.trim();
  if (pro) products.pro = pro;
  if (scale) products.scale = scale;
  return products;
}

/** Reverse lookup: Polar product id -> Land plan id. */
export function planForProductId(productId: string): PaidPlan | null {
  const products = configuredProducts();
  for (const plan of Object.keys(products) as PaidPlan[]) {
    if (products[plan] === productId) return plan;
  }
  return null;
}

/**
 * The Polar client.
 *
 * `getUserInfo` tells the component who the current user is. The `userId` is
 * the Better Auth user id — the same id we store in `user_plans.userId`, so a
 * Polar customer maps 1:1 onto a Land account.
 */
export const polar = new Polar<DataModel, Record<string, string>>(
  components.polar,
  {
    getUserInfo: async (ctx) => {
      /**
       * The component narrows the context type to just `runQuery`/`runMutation`,
       * but at runtime this is the real query/mutation/action context, which
       * carries the auth token.
       */
      const c = ctx as unknown as AnyCtx;
      const identity = await c.auth.getUserIdentity();
      if (!identity) {
        throw new Error("Not authenticated");
      }
      const user = await authComponent.safeGetAuthUser(c);
      return {
        userId: identity.subject,
        email: user?.email ?? "",
      };
    },
    products: configuredProducts(),
    // Live payments only: never let a stray POLAR_SERVER=sandbox value turn a
    // production checkout into a test-mode session.
    server: "production",
  }
);

export const {
  /** Creates a Polar checkout URL for the given products. */
  generateCheckoutLink,
  /** Creates a Polar customer-portal URL for the current user. */
  generateCustomerPortalUrl,
  /** Products keyed by the keys in `products` above (pro / scale). */
  getConfiguredProducts,
  /** Every product in the Polar organisation. */
  listAllProducts,
  /** All subscriptions (active and past) for the current user. */
  listAllSubscriptions,
  /** Switch the current user to a different product. */
  changeCurrentSubscription,
  /** Cancel the current user's subscription. */
  cancelCurrentSubscription,
} = polar.api();

/** True when the card checkout is fully configured. */
export function isPolarConfigured(): boolean {
  const products = configuredProducts();
  return Boolean(process.env.POLAR_ORGANIZATION_TOKEN?.trim()) &&
    Boolean(products.pro) &&
    Boolean(products.scale);
}

/**
 * The Polar product ids for each plan, keyed by plan id.
 *
 * Unlike the component's `getConfiguredProducts` this never calls the Polar
 * API, so it stays quiet (and cheap) while checkout is not set up yet.
 */
export const getConfiguredProductIds = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return {};
    return configuredProducts();
  },
});