"use client";

import { useMemo } from "react";
import { BlogGrid } from "@/components/arc/blocks/blog-grid/blog-grid";
import type { BlogPost } from "@/components/arc/blocks/blog-grid/blog-grid-data";
import { designCatalog } from "@/lib/design-catalog";
import { sitePreviewSrc } from "@/lib/site-url";

function toPost(item: (typeof designCatalog)[number]): BlogPost {
  // Approximate reading time so cards don't all claim the same length.
  const readTime = Math.max(
    3,
    Math.round(item.designMd.trim().split(/\s+/).length / 200),
  );
  return {
    id: item.id,
    title: item.name,
    excerpt: item.description,
    category: item.category,
    date: item.date,
    readTime,
    author: {
      name: "Land",
    },
    image: {
      src: sitePreviewSrc(item.siteUrl),
      alt: `Preview of ${item.name}`,
    },
    featured: item.featured,
    siteUrl: item.siteUrl,
    designMd: item.designMd,
    // Keep labels library-like instead of blog-like.
    sourceLabel: item.source === "refero" ? "Refero-inspired" : "Curated",
  };
}

export function DesignCatalogGrid() {
  const posts = useMemo(() => designCatalog.map(toPost), []);
  const categories = useMemo(
    () => Array.from(new Set(designCatalog.map((i) => i.category))).sort(),
    [],
  );

  return (
    <BlogGrid
      title="Design.md library"
      description="Browse ready-to-use design systems from standout sites. Open any style to preview the real site, then copy or download its design.md for your coding agent."
      posts={posts}
      categories={categories}
      pageSize={6}
      showFeatured={true}
    />
  );
}
