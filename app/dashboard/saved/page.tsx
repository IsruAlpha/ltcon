"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { BookmarkIcon, CheckIcon, CopyIcon, DownloadIcon, ExternalLinkIcon, Link2Icon } from "lucide-react";
import Link from "next/link";
import { SitePreviewImage } from "@/components/site-preview-image";
import { Button } from "@/components/ui/button";
import { isUnlimited } from "@/lib/plans";

/** Builds a CSV of the user's saved ideas and downloads it. */
function exportCsv(
  bookmarks: Array<{
    title: string;
    url: string;
    description?: string | null;
    createdAt: number;
  }>
) {
  const escape = (value: string) =>
    `"${value.replace(/"/g, '""')}"`;
  const rows = [
    ["Title", "URL", "Description", "Saved at"],
    ...bookmarks.map((bm) => [
      bm.title,
      bm.url,
      bm.description ?? "",
      new Date(bm.createdAt).toISOString(),
    ]),
  ];
  const csv = rows.map((row) => row.map(escape).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "land-saved-ideas.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export default function SavedPage() {
  const bookmarks = useQuery(api.bookmarks.listBookmarks) ?? [];
  const userPlan = useQuery(api.plans.getUserPlan);
  const removeBookmark = useMutation(api.bookmarks.removeBookmark);
  const getOrCreateSavedShare = useMutation(api.bookmarks.getOrCreateSavedShare);
  const [shareState, setShareState] = useState<"idle" | "loading" | "copied" | "error">("idle");

  const canExport = userPlan?.csvExport === true;
  const savedLabel = userPlan
    ? isUnlimited(userPlan.savedIdeas)
      ? `${bookmarks.length} ideas saved (unlimited)`
      : `${bookmarks.length} of ${userPlan.savedIdeas} ideas saved`
    : "";

  async function handleShareSavedIdeas() {
    setShareState("loading");
    try {
      const { shareId } = await getOrCreateSavedShare({});
      const shareUrl = new URL(`/s/${shareId}`, window.location.origin).toString();
      await navigator.clipboard.writeText(shareUrl);
      setShareState("copied");
      window.setTimeout(() => setShareState("idle"), 1600);
    } catch (error) {
      console.error("Failed to share saved ideas", error);
      setShareState("error");
      window.setTimeout(() => setShareState("idle"), 1600);
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-6 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">{savedLabel}</p>
        <div className="flex items-center gap-2">
          {bookmarks.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => void handleShareSavedIdeas()}
              disabled={shareState === "loading"}
            >
              {shareState === "copied" ? (
                <CheckIcon className="size-3.5" />
              ) : shareState === "error" ? (
                <Link2Icon className="size-3.5" />
              ) : (
                <CopyIcon className="size-3.5" />
              )}
              {shareState === "copied"
                ? "Link copied"
                : shareState === "error"
                  ? "Try again"
                  : shareState === "loading"
                    ? "Creating link..."
                    : "Share page"}
            </Button>
          )}
          {canExport && bookmarks.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => exportCsv(bookmarks)}
            >
              <DownloadIcon className="size-3.5" />
              Export as CSV
            </Button>
          )}
        </div>
      </div>
      {bookmarks.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-20">
          <BookmarkIcon className="size-10 text-muted-foreground/50" />
          <p className="text-muted-foreground text-sm">No saved ideas yet.</p>
          <Link
            href="/dashboard/projects"
            className="text-sm text-foreground underline underline-offset-4 hover:no-underline"
          >
            Browse projects to save some
          </Link>
        </div>
      ) : (
        <div className="projects-grid">
          {bookmarks.map((bm) => (
            <div key={bm._id} className="project-card">
              <div className="project-card__image">
                {bm.image ? (
                  // Bookmarks store the card image at save time — use it
                  // directly instead of round-tripping /api/preview per card.
                  <img
                    src={bm.image}
                    alt={bm.title || ""}
                    className="project-card__img"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <SitePreviewImage
                    url={bm.url}
                    title={bm.title}
                    className="project-card__img"
                  />
                )}
                <div className="project-card__overlay">
                  <div className="project-card__overlay-content">
                    <h3 className="project-card__title">{bm.title}</h3>
                    <div className="project-card__actions">
                      <a
                        href={bm.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="project-card__btn"
                      >
                        <ExternalLinkIcon className="size-3.5" />
                        View
                      </a>
                      <button
                        className="project-card__btn"
                        onClick={() => void removeBookmark({ url: bm.url })}
                        aria-label={`Remove ${bm.title}`}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
