import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchQuery } from "convex/nextjs";
import { makeFunctionReference } from "convex/server";
import { SiteHeader } from "@/components/site-header";
import { Footer } from "@/components/footer";
import { SitePreviewImage } from "@/components/site-preview-image";
import { getSiteOrigin } from "@/lib/project-site";
import { ExternalLinkIcon } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ shareId: string }> };

type SavedShare = {
  shareId: string;
  ownerName: string;
  updatedAt: number;
  items: Array<{
    title: string;
    url: string;
    description: string | null;
    image: string | null;
    favicon: string | null;
  }>;
};

const getSavedShareRef = makeFunctionReference<"query", { shareId: string }, SavedShare | null>(
  "bookmarks:getSavedShare",
);

async function resolveShare(shareId: string): Promise<SavedShare | null> {
  return await fetchQuery(getSavedShareRef, { shareId }).catch(() => null);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { shareId } = await params;
  const share = await resolveShare(shareId);
  if (!share) return { title: "Saved ideas not found — Land", robots: { index: false, follow: false } };

  const origin = getSiteOrigin();
  const path = `/s/${share.shareId}`;
  const title = `${share.ownerName}'s saved ideas — Land`;
  const description =
    share.items.length > 0
      ? `${share.items.length} curated project ideas saved by ${share.ownerName} on Land.`
      : `Saved project ideas from ${share.ownerName} on Land.`;
  const ogImage = new URL(`${path}/opengraph-image`, origin).toString();

  return {
    metadataBase: new URL(origin),
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: new URL(path, origin).toString(),
      siteName: "Land",
      type: "website",
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [ogImage] },
  };
}

export default async function SavedSharePage({ params }: Props) {
  const { shareId } = await params;
  const share = await resolveShare(shareId);
  if (!share) notFound();

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Shared saved ideas</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{share.ownerName}&apos;s taste</h1>
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">
            {share.items.length} saved project{share.items.length === 1 ? "" : "s"} curated on Land.
          </p>
        </div>

        {share.items.length === 0 ? (
          <div className="rounded-xl border bg-card p-8 text-sm text-muted-foreground">
            No saved ideas in this list yet.
          </div>
        ) : (
          <div className="projects-grid">
            {share.items.map((item) => (
              <div key={item.url} className="project-card">
                <div className="project-card__image">
                  {item.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.image} alt={item.title || ""} className="project-card__img" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
                  ) : (
                    <SitePreviewImage url={item.url} title={item.title} className="project-card__img" />
                  )}
                  <div className="project-card__overlay">
                    <div className="project-card__overlay-content">
                      <h3 className="project-card__title">{item.title}</h3>
                      <div className="project-card__actions">
                        <a href={item.url} target="_blank" rel="noopener noreferrer" className="project-card__btn">
                          <ExternalLinkIcon className="size-3.5" />
                          View
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-10">
          <Link href="/dashboard/projects" className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
            Discover more projects on Land
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
