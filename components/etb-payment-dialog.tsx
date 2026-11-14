'use client'

import { useState } from 'react'
import { useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { authClient } from '@/lib/auth-client'
import { X } from 'lucide-react'

const PLAN_PRICES: Record<string, number> = {
  pro: 1449,
  scale: 4669,
}

export function EtbPaymentDialog({
  plan,
  onClose,
  onSuccess,
}: {
  plan: 'pro' | 'scale'
  onClose: () => void
  onSuccess?: () => void
}) {
  const price = PLAN_PRICES[plan]
  const upgradePlan = useMutation(api.plans.upgradePlan)
  const { data: session, isPending } = authClient.useSession()
  const [mode, setMode] = useState<'reference' | 'image'>('reference')
  const [reference, setReference] = useState('')
  const [imageBase64, setImageBase64] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const signedIn = Boolean(session?.user)

  async function handleVerify() {
    setError(null)
    setLoading(true)
    try {
      const res = await fetch('/api/verify-payment', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(
          mode === 'image'
            ? { plan, imageBase64 }
            : reference.includes('http')
              ? { plan, url: reference }
              : { plan, reference }
        ),
      })
      const data = await res.json()
      if (!data.ok) {
        setError(data.error || 'Verification failed.')
        return
      }
      try {
        await upgradePlan({ plan, receiptRef: data.ref })
        setSuccess(true)
        onSuccess?.()
      } catch (e) {
        setError(
          e instanceof Error
            ? e.message
            : 'Failed to activate your plan. Contact support.'
        )
      }
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-background w-full max-w-md rounded-xl border p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <h3 className="font-serif text-xl font-medium">
            Upgrade to {plan === 'pro' ? 'Pro' : 'Scale'} — {price} Birr/month
          </h3>
          <button onClick={onClose} aria-label="Close">
            <X className="size-4" />
          </button>
        </div>

        {!signedIn ? (
          <div className="mt-4">
            <p className="text-sm font-medium text-amber-500">Sign in to continue</p>
            <p className="text-muted-foreground mt-1 text-sm">
              You need a Land account before you can purchase a plan. Create one or sign in, then come back to this page.
            </p>
            <div className="mt-4 flex gap-2">
              <a
                href={`/signup?next=${encodeURIComponent(`/pricing?plan=${plan}&currency=etb`)}`}
                className="flex-1 rounded-md bg-foreground px-4 py-2 text-center text-sm text-background"
              >
                Create account
              </a>
              <a
                href={`/login?next=${encodeURIComponent(`/pricing?plan=${plan}&currency=etb`)}`}
                className="flex-1 rounded-md border px-4 py-2 text-center text-sm"
              >
                Sign in
              </a>
            </div>
          </div>
        ) : success ? (
          <div className="mt-4">
            <p className="text-green-500 font-medium">Payment verified!</p>
            <p className="text-muted-foreground mt-1 text-sm">
              Your {plan === 'pro' ? 'Pro' : 'Scale'} plan is now active. Enjoy the extra tokens.
            </p>
            <button
              onClick={onClose}
              className="mt-4 rounded-md bg-foreground px-4 py-2 text-sm text-background"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <ol className="text-muted-foreground mt-4 list-decimal space-y-1 pl-5 text-sm">
              <li>
                Send <strong>{price} Birr</strong> via Telebirr to{' '}
                <strong>0970538510</strong>.
              </li>
              <li>Copy the receipt link or reference code (or take a screenshot).</li>
              <li>Paste it below so we can verify it.</li>
            </ol>

            <div className="mt-4 flex gap-2">
              <button
                onClick={() => setMode('reference')}
                className={`rounded-full px-3 py-1 text-xs ${mode === 'reference' ? 'bg-foreground text-background' : 'border'}`}
              >
                Receipt link / code
              </button>
              <button
                onClick={() => setMode('image')}
                className={`rounded-full px-3 py-1 text-xs ${mode === 'image' ? 'bg-foreground text-background' : 'border'}`}
              >
                Screenshot
              </button>
            </div>

            {mode === 'reference' ? (
              <input
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="https://transactioninfo.ethiotelecom.et/receipt/... or reference code"
                className="mt-3 w-full rounded-md border bg-transparent px-3 py-2 text-sm"
              />
            ) : (
              <input
                type="file"
                accept="image/*"
                className="mt-3 w-full text-sm"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  const reader = new FileReader()
                  reader.onload = () => {
                    const result = String(reader.result || '')
                    setImageBase64(result.split(',')[1] || null)
                  }
                  reader.readAsDataURL(file)
                }}
              />
            )}

            {error && <p className="mt-3 text-sm text-red-500">{error}</p>}

            <button
              onClick={handleVerify}
              disabled={loading || isPending || (mode === 'reference' ? !reference.trim() : !imageBase64)}
              className="mt-4 w-full rounded-md bg-foreground px-4 py-2 text-sm text-background disabled:opacity-50"
            >
              {loading ? 'Verifying...' : 'Verify payment & upgrade'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
