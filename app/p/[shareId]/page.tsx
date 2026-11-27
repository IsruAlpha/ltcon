import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchQuery } from "convex/nextjs";
import { makeFunctionReference } from "convex/server";
import sites from "@/public/sites.json";
import { decodeProjectShareId, projectSharePath } from "@/lib/project-share";
import { getSiteOrigin } from "@/lib/project-site";
import { ProjectShareCard } from "./project-share-card";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ shareId: string }>;
};

type SharedProject = {
  title: string;
  url: string;
  description: string | null;
  image: string | null;
  favicon: string | null;
};

const getProjectByUrlRef = makeFunctionReference<
  "query",
  { url: string },
  {
    title: string;
    url: string;
    description: string | null;
    image: string | null;
    favicon: string | null;
    source: "crawled" | "submission";
  } | null
>("crawlerQueries:getProjectByUrl");

function normalizeUrl(url: string): string {
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    const path = parsed.pathname.replace(/\/+$/, "");
    return `${host}${path}${parsed.search}`;
  } catch {
    return url
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .replace(/\/+$/, "");
  }
}

function hostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

async function resolveProject(shareId: string): Promise<SharedProject | null> {
  const decodedUrl = decodeProjectShareId(shareId);
  if (!decodedUrl) return null;

  const fromConvex = await fetchQuery(getProjectByUrlRef, {
    url: decodedUrl,
  }).catch(() => null);

  if (fromConvex) {
    return {
      title: fromConvex.title,
      url: fromConvex.url,
      description: fromConvex.description,
      image: fromConvex.image,
      favicon: fromConvex.favicon,
    };
  }

  const key = normalizeUrl(decodedUrl);
  const curated = (sites as SharedProject[]).find(
    (site) => normalizeUrl(site.url) === key,
  );
  if (curated) {
    return {
      title: curated.title || hostname(curated.url),
      url: curated.url,
      description: curated.description ?? null,
      image: curated.image ?? null,
      favicon: curated.favicon ?? null,
    };
  }

  // Fallback: keep valid share links working even when Convex is unavailable
  // or the project is no longer in the live dataset.
  return {
    title: hostname(decodedUrl),
    url: decodedUrl,
    description: "Discover this project on Land.",
    image: null,
    favicon: `https://www.google.com/s2/favicons?domain=${hostname(decodedUrl)}&sz=128`,
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { shareId } = await params;
  const project = await resolveProject(shareId);
  if (!project) {
    return {
      title: "Project not found — Land",
      robots: { index: false, follow: false },
    };
  }

  const origin = getSiteOrigin();
  const sharePath = projectSharePath(project.url);
  const shareUrl = new URL(sharePath, origin).toString();
  const ogImage = new URL(`${sharePath}/opengraph-image`, origin).toString();
  const title = `${project.title} — Discovered on Land`;
  const description =
    project.description ||
    `Discover ${project.title} on Land — curated project inspiration from across the web.`;

  return {
    metadataBase: new URL(origin),
    title,
    description,
    alternates: { canonical: sharePath },
    openGraph: {
      title,
      description,
      url: shareUrl,
      siteName: "Land",
      type: "website",
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: `${project.title} preview`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function ProjectSharePage({ params }: Props) {
  const { shareId } = await params;
  const project = await resolveProject(shareId);
  if (!project) notFound();

  return <ProjectShareCard project={project} />;
}
