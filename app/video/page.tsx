import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { Footer } from "@/components/footer";
import { VideoPromoStudio } from "@/components/video-promo-studio";

export const metadata: Metadata = {
  title: "Launch Video — Land",
  description:
    "Watch the Land product launch film. Discover hand-picked project ideas from 40+ curated sources with AI — stop searching, start building.",
  openGraph: {
    title: "Land — Product Launch Video",
    description:
      "Discover hand-picked project ideas from 40+ curated sources with AI. Stop searching, start building.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Land — Product Launch Video",
    description:
      "Discover hand-picked project ideas from 40+ curated sources with AI. Stop searching, start building.",
  },
};

export default function VideoPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <VideoPromoStudio />
      </main>
      <Footer />
    </>
  );
}
