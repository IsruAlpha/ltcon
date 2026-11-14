import { HeroSection02 } from "@/components/ui/hero-02";
import { BentoSection } from "@/components/bento-section";
import { FeatureSection } from "@/components/feature-section";
import { FaqSection } from "@/components/faq";
import { Footer } from "@/components/footer";
import { SiteHeader } from "@/components/site-header";
import ContentSection from "@/components/content-3";

export default function Home() {
  return (
    <main id="top">
      <SiteHeader />
      <HeroSection02 />
      <ContentSection />
      <BentoSection />
      <FeatureSection />
      <FaqSection />
      <Footer />
    </main>
  );
}
