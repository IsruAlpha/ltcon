import { HeroSection02 } from "@/components/ui/hero-02";
import MistFeatures10 from "@/components/features-10";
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
      <MistFeatures10 />
      <FeatureSection />
      <FaqSection />
      <Footer />
    </main>
  );
}
