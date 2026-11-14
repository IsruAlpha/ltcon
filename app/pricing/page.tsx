import { SiteHeader } from "@/components/site-header"
import { Footer } from "@/components/footer"
import { BackToHome } from "@/components/back-to-home"
import Pricing from "@/components/pricing-2"

export default async function PricingPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>
}) {
  const { reason } = await searchParams
  return (
    <>
      <SiteHeader />
      <main className="pricing-page">
        <div className="pricing-page__back">
          <BackToHome />
        </div>

        {reason === "tokens" && (
          <p className="mx-auto max-w-3xl px-6 pt-6 text-center text-sm text-muted-foreground">
            You&apos;ve used all the tokens on your current plan. Upgrade below to keep chatting with Land.
          </p>
        )}

        <Pricing />
      </main>
      <Footer />
    </>
  )
}
