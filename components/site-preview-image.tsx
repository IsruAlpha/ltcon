"use client";

import { useState } from "react";
import { siteFaviconSrc, sitePreviewSrc } from "@/lib/site-url";

export function SitePreviewImage({
  url,
  title,
  className,
}: {
  url: string;
  title?: string | null;
  className?: string;
}) {
  const [src, setSrc] = useState(sitePreviewSrc(url));
  const [failed, setFailed] = useState(false);
  const favicon = siteFaviconSrc(url);

  if (failed) {
    return (
      <div className="project-card__placeholder">
        {favicon ? (
          <img src={favicon} alt="" className="project-card__favicon" />
        ) : (
          <span className="text-lg font-bold text-muted-foreground">
            {title?.charAt(0) || "?"}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={title || ""}
      className={className}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => {
        if (!src.includes("fallback=")) {
          setSrc(sitePreviewSrc(url, "mshot"));
          return;
        }
        if (src.includes("fallback=mshot")) {
          setSrc(sitePreviewSrc(url, "thum"));
          return;
        }
        setFailed(true);
      }}
    />
  );
}
