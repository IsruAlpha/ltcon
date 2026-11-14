import type { ActionCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import { planForProductId, type PaidPlan } from "./polar";

/**
 * Grants (or revokes) a Land plan based on a Polar subscription event.
 *
 * The component's webhook handler already keeps its own subscription table in
 * sync — this only mirrors the state into Land's `user_plans` table so the
 * chat token limits and the pricing page agree with what the user paid for.
 */

type SubscriptionEventData = {
  id?: string;
  customerId?: string;
  productId?: string;
  status?: string;
  endedAt?: Date | string | null;
  canceledAt?: Date | string | null;
  metadata?: Record<string, unknown>;
};

/** Subscription states that do not entitle the user to a paid plan. */
function isActiveStatus(status: string | undefined): boolean {
  return status === "active" || status === "trialing";
}

/**
 * Finds the Land account behind a subscription.
 *
 * 1. The checkout metadata carries `userId` — the cheapest and most reliable
 *    path.
 * 2. Otherwise fall back to the Polar customer, which the component creates
 *    with `metadata.userId` in it.
 */
async function resolveUserId(
  ctx: ActionCtx,
  data: SubscriptionEventData
): Promise<string | null> {
  const fromMetadata = data.metadata?.userId;
  if (typeof fromMetadata === "string" && fromMetadata) {
    return fromMetadata;
  }

  // Fallback: ask Polar for the customer and read the metadata we set there.
  const token = process.env.POLAR_ORGANIZATION_TOKEN?.trim();
  if (!token || !data.customerId) return null;

  try {
    const res = await fetch(`https://api.polar.sh/v1/customers/${data.customerId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const customer = await res.json().catch(() => null);
    const userId = customer?.metadata?.userId;
    return typeof userId === "string" && userId ? userId : null;
  } catch (err) {
    console.error("[polar] could not resolve customer:", err);
    return null;
  }
}

/** Which Land plan does this subscription entitle the user to? */
function resolvePlan(data: SubscriptionEventData): PaidPlan | null {
  if (!data.productId) return null;
  const byProduct = planForProductId(data.productId);

  if (byProduct) return byProduct;

  // The product ids may not be configured (or the product may have been
  // renamed) — fall back to the price recorded on the subscription.
  const plan = data.metadata?.plan;
  if (plan === "pro" || plan === "scale") return plan;

  return null;
}

/**
 * Called for `subscription.created` and `subscription.updated`.
 */
export async function syncLandPlan(
  ctx: ActionCtx,
  data: SubscriptionEventData
): Promise<void> {
  const userId = await resolveUserId(ctx, data);
  if (!userId) {
    console.warn(
      "[polar] could not find the Land user for subscription",
      data.id,
      "- skipping plan sync"
    );
    return;
  }

  const plan = resolvePlan(data);
  if (!plan) {
    console.warn("[polar] unknown product for subscription", data.productId);
    return;
  }

  const active = isActiveStatus(data.status) && !data.endedAt;

  if (!active) {
    // Cancelled / expired — drop back to the free tier.
    await ctx.runMutation(internal.plans.downgradePlan, { userId });
    return;
  }

  await ctx.runMutation(internal.plans.fulfillUpgrade, {
    userId,
    plan,
    receiptRef: `polar:${data.id ?? "unknown"}`,
  });
}
