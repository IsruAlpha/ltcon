"use client";

import { useMemo } from "react";
import { BlogGrid } from "@/components/arc/blocks/blog-grid/blog-grid";
import type { BlogPost } from "@/components/arc/blocks/blog-grid/blog-grid-data";
import { designCatalog } from "@/lib/design-catalog";
import { sitePreviewSrc } from "@/lib/site-url";

function toPost(item: (typeof designCatalog)[number]): BlogPost {
  return {
    id: item.id,
    title: item.name,
    excerpt: item.description,
    category: item.category,
    date: item.date,
    readTime: 5,
    author: {
      name: item.source === "refero" ? "Refero-inspired" : "Land",
    },
    image: {
      src: sitePreviewSrc(item.siteUrl),
      alt: `Preview of ${item.name}`,
    },
    featured: item.featured,
    siteUrl: item.siteUrl,
    designMd: item.designMd,
    sourceLabel: item.source === "refero" ? "Refero-inspired" : "Land pick",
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
