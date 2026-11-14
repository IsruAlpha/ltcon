import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { Footer } from "@/components/footer";
import { BackToHome } from "@/components/back-to-home";
import { DocsContent } from "@/components/docs-content";

export const metadata: Metadata = {
  title: "Documentation — Land",
  description:
    "How Land works, what we collect and how we protect it, and the terms that apply when you use Land.",
  alternates: { canonical: "/docs" },
};

export default function DocsPage() {
  return (
    <>
      <SiteHeader />
      <main className="pb-4">
        <div className="mx-auto w-full max-w-6xl px-4 pt-8 sm:px-6">
          <BackToHome />
        </div>
        <DocsContent />
      </main>
      <Footer />
    </>
  );
}
