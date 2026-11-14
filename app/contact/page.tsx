import { SiteHeader } from "@/components/site-header"
import { Footer } from "@/components/footer"
import { BackToHome } from "@/components/back-to-home"
import { ContactSection } from "@/components/contact-section"

export default function ContactPage() {
  return (
    <>
      <SiteHeader />
      <main className="contact-page">
        <div className="contact-page__back">
          <BackToHome />
        </div>

        <div className="contact-page__inner">
          <ContactSection />
        </div>
      </main>
      <Footer />
    </>
  )
}
