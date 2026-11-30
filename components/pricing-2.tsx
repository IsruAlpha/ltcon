'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAction, useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { EtbPaymentDialog } from '@/components/etb-payment-dialog'
import { PlanComparison } from '@/components/arc/blocks/plan-comparison/plan-comparison'
import { authClient } from '@/lib/auth-client'
import type { PlanId } from '@/lib/plans'

type PaidPlan = 'pro' | 'scale'

const PLAN_NAMES: Record<PaidPlan, string> = {
  pro: 'Pro',
  scale: 'Scale',
}

function isPaidPlan(value: string | null): value is PaidPlan {
  return value === 'pro' || value === 'scale'
}

export default function Pricing() {
  const router = useRouter()
  const [currency, setCurrency] = useState<'usd' | 'etb'>('usd')
  const [paymentPlan, setPaymentPlan] = useState<PaidPlan | null>(null)
  const [checkoutError, setCheckoutError] = useState<string | null>(null)
  const [checkoutPending, setCheckoutPending] = useState(false)
  const [checkoutSuccess, setCheckoutSuccess] = useState<PaidPlan | null>(null)
  const [authNotice, setAuthNotice] = useState<string | null>(null)

  // Mark the signed-in user's plan as "Current plan" in the comparison.
  const userPlan = useQuery(api.plans.getUserPlan)
  const currentPlanId = userPlan?.plan as PlanId | undefined

  const { data: session, isPending: authPending } = authClient.useSession()
  const isSignedIn = Boolean(session?.user)

  const createCheckout = useAction(api.polar.generateCheckoutLink)

  // The Polar product ids for each plan (synced from the Polar dashboard).
  const polarProducts = useQuery(api.polar.getConfiguredProductIds)

  const startPolarCheckout = useCallback(
    async (plan: PaidPlan) => {
      setCheckoutError(null)

      const productId = polarProducts?.[plan]
      if (!productId) {
        setCheckoutError(
          'Card checkout is not configured yet. Please use the Birr (ETB) option or contact support.'
        )
        return
      }

      setCheckoutPending(true)
      try {
        const origin = window.location.origin
        const { url } = await createCheckout({
          productIds: [productId],
          origin,
          successUrl: `${origin}/pricing?checkout=success&plan=${plan}`,
          metadata: { plan },
        })
        if (url) {
          // A sandbox checkout URL means the backend is not using the live
          // Polar organisation. Fail clearly instead of sending a paying
          // customer into a test-mode page.
          if (/sandbox/i.test(url)) {
            setCheckoutError(
              'Card checkout is still in test mode. Please contact support.'
            )
            return
          }
          window.location.href = url
          return
        }
        setCheckoutError('Could not start checkout. Please try again.')
      } catch (err) {
        setCheckoutError(
          err instanceof Error ? err.message : 'Could not start checkout.'
        )
      } finally {
        setCheckoutPending(false)
      }
    },
    [createCheckout, polarProducts]
  )

  const startPolarCheckoutRef = useRef(startPolarCheckout)
  useEffect(() => {
    startPolarCheckoutRef.current = startPolarCheckout
  }, [startPolarCheckout])

  // ── URL parameters ───────────────────────────────────────────────────────
  // /pricing?plan=pro&currency=etb — where a user is sent to finish a
  // purchase after signing in, and /pricing?checkout=success&plan=pro —
  // where Polar redirects back after paying.
  const [pendingPlan, setPendingPlan] = useState<PaidPlan | null>(null)
  const resumedRef = useRef(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)

    const currencyParam = params.get('currency')
    if (currencyParam === 'etb' || currencyParam === 'usd') {
      setCurrency(currencyParam)
    }

    const planParam = params.get('plan')
    if (isPaidPlan(planParam)) {
      setPendingPlan(planParam)
    }

    if (params.get('checkout') === 'success') {
      setCheckoutSuccess(isPaidPlan(planParam) ? planParam : 'pro')
    }
  }, [])

  // Once the user is signed in, pick up where they left off.
  useEffect(() => {
    if (!pendingPlan || !isSignedIn || resumedRef.current) return
    resumedRef.current = true
    if (currency === 'etb') {
      setPaymentPlan(pendingPlan)
    } else {
      void startPolarCheckoutRef.current(pendingPlan)
    }
  }, [pendingPlan, isSignedIn, currency])

  // Reflect the granted plan once the webhook lands.
  useEffect(() => {
    if (!checkoutSuccess) return
    if (currentPlanId === checkoutSuccess) {
      setCheckoutSuccess(null)
    }
  }, [currentPlanId, checkoutSuccess])

  /**
   * A click that lands while the session is still loading must not be
   * treated as "signed out" — otherwise a signed-in user gets bounced to
   * the sign-up page. We queue the selection and replay it once we know.
   */
  const queuedPlanRef = useRef<string | null>(null)
  useEffect(() => {
    if (authPending) return
    const queued = queuedPlanRef.current
    if (!queued) return
    queuedPlanRef.current = null
    handleSelectPlanRef.current?.(queued)
  }, [authPending, isSignedIn])

  const handleSelectPlanRef = useRef<((planId: string) => void) | null>(null)

  function handleSelectPlan(planId: string) {
    setCheckoutError(null)
    setAuthNotice(null)

    // Hobby is the free tier — no payment involved.
    if (planId === 'hobby') {
      router.push(isSignedIn ? '/dashboard/chat' : '/signup?next=/pricing')
      return
    }

    const plan = planId as PaidPlan

    // Everyone needs an account before they can buy anything.
    if (!isSignedIn) {
      const next = `/pricing?plan=${plan}&currency=${currency}`
      setAuthNotice('Create an account (or sign in) to continue with checkout.')
      router.push(`/signup?next=${encodeURIComponent(next)}`)
      return
    }

    if (currency === 'etb') {
      // Telebirr — manual transfer, verified against the receipt.
      setPaymentPlan(plan)
      return
    }

    // USD — Polar.sh hosted checkout.
    void startPolarCheckout(plan)
  }

  handleSelectPlanRef.current = handleSelectPlan

  function requestPlan(planId: string) {
    if (authPending) {
      queuedPlanRef.current = planId
      return
    }
    handleSelectPlan(planId)
  }

  const busy = checkoutPending || authPending
  const activePaidPlan =
    currentPlanId === 'pro' || currentPlanId === 'scale'
      ? (currentPlanId as PaidPlan)
      : null

  return (
    <section className="surface-dark @container py-24">
      <div className="mx-auto max-w-6xl px-6">
        {(checkoutSuccess || activePaidPlan) && (
          <div
            className="mb-8 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300"
            role="status"
          >
            {checkoutSuccess
              ? `Payment received — activating your ${PLAN_NAMES[checkoutSuccess]} plan…`
              : `Your ${PLAN_NAMES[activePaidPlan!]} plan is active.`}
          </div>
        )}

        {checkoutError && (
          <div
            className="mb-8 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
            role="alert"
          >
            {checkoutError}
          </div>
        )}

        {authNotice && (
          <div
            className="mb-8 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-300"
            role="status"
          >
            {authNotice}
          </div>
        )}

        <PlanComparison
          currency={currency}
          onCurrencyChange={setCurrency}
          onSelectPlan={requestPlan}
          currentPlanId={currentPlanId}
        />

        {busy && (
          <p className="mt-6 text-center text-sm text-muted-foreground" role="status">
            {checkoutPending ? 'Opening secure checkout…' : 'Checking your session…'}
          </p>
        )}

        <p className="mt-8 text-center text-xs text-muted-foreground">
          {!isSignedIn
            ? 'You need an account to purchase a plan — sign up free, then upgrade whenever you are ready.'
            : currency === 'etb'
              ? 'Birr payments are verified manually against your Telebirr receipt.'
              : 'Card payments are processed securely by Polar.sh.'}
        </p>
      </div>
      {paymentPlan && (
        <EtbPaymentDialog
          plan={paymentPlan}
          onClose={() => setPaymentPlan(null)}
          onSuccess={() => {
            setPaymentPlan(null)
            router.refresh()
          }}
        />
      )}
    </section>
  )
}
