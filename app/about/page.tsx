import { SiteHeader } from "@/components/site-header"
import { Footer } from "@/components/footer"
import { BackToHome } from "@/components/back-to-home"
import { Integrations } from "@/components/integrations"

export default function AboutPage() {
  return (
    <>
      <SiteHeader />
      <main className="about-page">
        <div className="about-page__back">
          <BackToHome />
        </div>

        <Integrations />
      </main>
      <Footer />
    </>
  )
}
