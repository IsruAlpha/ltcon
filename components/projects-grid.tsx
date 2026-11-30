"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import {
  BookmarkIcon,
  CheckIcon,
  ExternalLinkIcon,
  MoreHorizontalIcon,
  SearchIcon,
} from "lucide-react";
import { useCopyFeedback } from "@/components/arc/lib/use-copy-feedback";
import { absoluteProjectShareUrl } from "@/lib/project-share";

interface Site {
  title: string | null;
  url: string;
  description: string | null;
  favicon: string | null;
  image: string | null;
  /** Recency used for ordering: 0 = curated entry, otherwise ms timestamp. */
  addedAt: number;
  /** Where the site came from (a crawl seed gallery, a submission, or curated). */
  source?: string | null;
}

/** `https://www.a.com/`, `https://a.com` and `http://a.com` collapse to one key. */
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

/** Hostname of a source URL, e.g. "https://godly.website" → "godly.website". */
function sourceKey(source?: string | null): string {
  if (!source) return "other";
  try {
    return new URL(source).hostname.replace(/^www\./, "");
  } catch {
    return "other";
  }
}

// ─── Categories (filter chips on /projects) ──────────────────────────────────

type CategoryId = "mobile" | "web" | "landing" | "templates" | "tools" | "social";

/** Chip order: "all" first, then every category the grid can produce. */
const CATEGORY_FILTERS: { id: CategoryId | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "mobile", label: "Mobile inspo" },
  { id: "web", label: "Website inspo" },
  { id: "landing", label: "Landing pages" },
  { id: "templates", label: "Templates" },
  { id: "tools", label: "Design tools" },
  { id: "social", label: "Social posts" },
];

/**
 * Known galleries/resources by bare hostname (suffix-matched, so
 * subdomains like `styles.refero.design` and `ui.shadcn.com` resolve).
 */
const HOST_CATEGORY: Record<string, CategoryId> = {
  // Mobile / app UI inspiration
  "screensdesign.com": "mobile",
  "mobbin.com": "mobile",
  "pageflows.com": "mobile",
  "uisources.com": "mobile",
  "screenlane.com": "mobile",
  "collectui.com": "mobile",
  "refero.design": "mobile",
  "uigarage.net": "mobile",
  "uimovement.com": "mobile",
  "littlebigdetails.com": "mobile",
  "mediaqueri.es": "mobile",
  "inspirationui.com": "mobile",

  // Website design galleries
  "godly.website": "web",
  "land-book.com": "web",
  "onepagelove.com": "web",
  "minimal.gallery": "web",
  "httpster.net": "web",
  "siteinspire.com": "web",
  "webdesigninspirations.com": "web",
  "bestwebsite.gallery": "web",
  "cssdesignawards.com": "web",
  "brutalistwebsites.com": "web",
  "darkmodedesign.com": "web",
  "hoverstat.es": "web",
  "curated.design": "web",
  "designshack.net": "web",
  "awwwards.com": "web",
  "dribbble.com": "web",
  "behance.net": "web",
  "gatsbyjs.com": "web",
  "footer.design": "web",
  "sitebuilderreport.com": "web",
  "muz.li": "web",
  "webflow.com": "web",

  // Landing-page galleries
  "saaslandingpage.com": "landing",
  "landingfolio.com": "landing",
  "lapa.ninja": "landing",
  "landing.love": "landing",
  "saaspo.com": "landing",
  "saasframe.io": "landing",

  // Templates & themes
  "themeforest.net": "templates",
  "templatemo.com": "templates",
  "squarespace.com": "templates",
  "framer.com": "templates",
  "framer.link": "templates",
  "readymag.com": "templates",
  "creative-tim.com": "templates",
  "flatlogic.com": "templates",
  "tailwindui.com": "templates",
  "creativemarket.com": "templates",

  // Design tools & resources
  "figma.com": "tools",
  "iconfinder.com": "tools",
  "uxtools.co": "tools",
  "ui-patterns.com": "tools",
  "fontsinuse.com": "tools",
  "typewolf.com": "tools",
  "streamlinehq.com": "tools",
  "designrush.com": "tools",
  "shadcn.com": "tools",
  "sidebar.io": "tools",
  "logggos.com": "tools",
  "are.na": "tools",
  "cosmos.so": "tools",
  "github.com": "tools",
  "producthunt.com": "tools",
  "crisp.im": "tools",
  "superlist.com": "tools",

  // Social / video posts
  "x.com": "social",
  "twitter.com": "social",
  "youtube.com": "social",
};

function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

/**
 * Where a card belongs in the filter. Host table first (longest match wins
 * for subdomains), then light keyword hints for anything unknown — user
 * submissions mostly — and finally Website inspo as the broad default.
 */
function categorize(site: Site): CategoryId {
  const host = hostnameOf(site.url);
  let matched: CategoryId | undefined;
  let bestLength = -1;
  for (const [key, id] of Object.entries(HOST_CATEGORY)) {
    if ((host === key || host.endsWith(`.${key}`)) && key.length > bestLength) {
      matched = id;
      bestLength = key.length;
    }
  }
  if (matched) return matched;

  const text = `${site.url} ${site.title ?? ""} ${site.description ?? ""}`;
  if (/landing[\s-]page|above the fold|hero section/i.test(text)) return "landing";
  if (/mobile app|onboarding|paywall|app (ui|screens?)|ios\b|android\b/i.test(text)) return "mobile";
  if (/template|wordpress theme|boilerplate/i.test(text)) return "templates";
  if (/\bfigma\b|icon set|font pair|design (tool|plugin)/i.test(text)) return "tools";
  if (/\btweet\b|\bon x\b|youtube\.com|video/i.test(text)) return "social";
  return "web";
}

/**
 * Round-robin the sites by where they came from, so a crawl run that
 * found five mobile galleries doesn't show five mobile galleries in a
 * row. Newest stays first inside each source, and the mix recomputes
 * whenever a crawl or submission adds sites.
 */
function mixBySource(sites: Site[]): Site[] {
  const buckets = new Map<string, Site[]>();
  for (const site of sites) {
    const key = sourceKey(site.source);
    const bucket = buckets.get(key);
    if (bucket) bucket.push(site);
    else buckets.set(key, [site]);
  }

  const lists = [...buckets.values()];
  const mixed: Site[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const list of lists) {
      const next = list.shift();
      if (next) {
        mixed.push(next);
        added = true;
      }
    }
  }
  return mixed;
}

/**
 * Category-first mix: sources alternate inside each category (so 46
 * screensdesign pages don't read as one block), then the categories
 * themselves round-robin across the grid — mobile inspo, website
 * galleries, landing pages and X posts stay interleaved as you scroll.
 * The starting category rotates with the site count, so the pattern
 * reshuffles every time new projects land yet stays deterministic
 * (no Math.random — the grid must render identically on server and client).
 */
function mixByCategory(sites: Site[]): Site[] {
  const buckets = new Map<CategoryId, Site[]>();
  for (const site of sites) {
    const id = categorize(site);
    const bucket = buckets.get(id);
    if (bucket) bucket.push(site);
    else buckets.set(id, [site]);
  }
  if (buckets.size <= 1) return sites;

  const lists = [...buckets.values()].map(mixBySource);
  const start = sites.length % lists.length;
  const ordered = [...lists.slice(start), ...lists.slice(0, start)];

  const mixed: Site[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const list of ordered) {
      const next = list.shift();
      if (next) {
        mixed.push(next);
        added = true;
      }
    }
  }
  return mixed;
}

export function ProjectsGrid({ sites }: { sites: Site[] }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<CategoryId | "all">("all");
  const [bookmarkError, setBookmarkError] = useState("");
  // Touch devices have no hover, so actions stay tucked away until the card's
  // small "more" button is tapped. This keeps the grid from looking stuck in
  // a permanent hover state on phones.
  const [revealedCard, setRevealedCard] = useState<string | null>(null);
  const bookmarks = useQuery(api.bookmarks.listBookmarks) ?? [];
  const approvedSubmissions = useQuery(api.submissions.listApproved);
  // No client-side cap: the "All" chip must reflect every crawled site, not
  // just the first page the browser happened to load.
  const crawledSites = useQuery(api.crawlerQueries.listCrawledSites, {});
  // Surfaced so a broken crawler is visible to users instead of silently
  // showing a grid that stopped growing weeks ago.
  const crawlerHealth = useQuery(api.crawlerQueries.crawlerHealth);
  const toggleBookmark = useMutation(api.bookmarks.toggleBookmark);
  const share = useCopyFeedback(1600);

  async function handleShare(url: string, button: HTMLButtonElement | null) {
    const shareUrl = absoluteProjectShareUrl(url, window.location.origin);

    const copied = await share.copy(shareUrl, url);
    if (copied) {
      button?.blur();
      return;
    }

    try {
      if (typeof navigator.share === "function") {
        await navigator.share({
          title: "Check out this project on Land",
          url: shareUrl,
        });
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      console.error("Failed to share project link", error);
    } finally {
      button?.blur();
    }
  }

  const allSites = useMemo(() => {
    const submitted: Site[] =
      approvedSubmissions?.map((s) => ({
        title: s.title,
        url: s.url,
        description: s.description ?? null,
        favicon: null,
        image: s.image ?? null,
        addedAt: s.createdAt ?? 0,
      })) ?? [];
    const crawled: Site[] =
      crawledSites?.map((s) => ({
        title: s.title,
        url: s.url,
        description: s.description ?? null,
        favicon: s.favicon ?? null,
        image: s.image ?? null,
        addedAt: s.crawledAt ?? 0,
        source: s.source ?? null,
      })) ?? [];

    // The same project can come from sites.json, an approved submission and the
    // crawler. Keep one card per URL (first source wins) and fill any blank
    // fields from the duplicates so nothing is lost.
    const byUrl = new Map<string, Site>();
    for (const site of [...sites, ...submitted, ...crawled]) {
      const key = normalizeUrl(site.url);
      const existing = byUrl.get(key);

      if (!existing) {
        byUrl.set(key, site);
        continue;
      }

      byUrl.set(key, {
        ...existing,
        title: existing.title || site.title,
        description: existing.description || site.description,
        favicon: existing.favicon || site.favicon,
        image: existing.image || site.image,
        addedAt: existing.addedAt,
      });
    }

    // Newest first inside each source, sources round-robin inside their
    // category, categories round-robin across the grid — so a fresh crawl
    // never floods the top of the page with one kind of site.
    // Array#sort is stable, so ties keep their source order.
    const sorted = [...byUrl.values()].sort((a, b) => b.addedAt - a.addedAt);
    return mixByCategory(sorted);
  }, [sites, approvedSubmissions, crawledSites]);

  // "N New projects added today" — everything the crawler or an approved
  // submission brought in since local midnight. It rolls over at midnight, so
  // tomorrow the pill reads tomorrow's crawl, and it updates live (Convex
  // subscription) the moment a crawl finishes saving its rows. The pill is
  // always visible — it reads 0 on days nothing was added.
  const newToday = useMemo(() => {
    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);
    const cutoff = dayStart.getTime();

    let count = 0;
    for (const site of allSites) {
      if (site.addedAt >= cutoff) count += 1;
    }
    return count;
  }, [allSites]);

  const bookmarkedUrls = new Set(bookmarks.map((b) => b.url));

  // Convex returns undefined until the first page of results arrives — show
  // a skeleton instead of a silent empty grid that reads as "no projects".
  const isLoading = crawledSites === undefined || approvedSubmissions === undefined;

  // Search first, then the category chips. Counts come from the search
  // results, so a chip always shows how many cards clicking it would reveal.
  const searchMatches = useMemo(() => {
    return allSites.filter((site) => {
      if (!search) return true;
      const q = search.toLowerCase();
      return (
        site.title?.toLowerCase().includes(q) ||
        site.description?.toLowerCase().includes(q) ||
        site.url.toLowerCase().includes(q)
      );
    });
  }, [allSites, search]);

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryId | "all", number> = {
      all: searchMatches.length,
      mobile: 0,
      web: 0,
      landing: 0,
      templates: 0,
      tools: 0,
      social: 0,
    };
    for (const site of searchMatches) counts[categorize(site)] += 1;
    return counts;
  }, [searchMatches]);

  const filtered =
    category === "all"
      ? searchMatches
      : searchMatches.filter((site) => categorize(site) === category);

  async function handleBookmark(site: Site) {
    setBookmarkError("");
    try {
      await toggleBookmark({
        url: site.url,
        title: site.title || site.url,
        description: site.description || undefined,
        favicon: site.favicon || undefined,
        image: site.image || undefined,
      });
    } catch (err) {
      // Convex wraps server errors as "[CONVAX ...] Uncaught Error: <message> at handler ..."
      const raw = err instanceof Error ? err.message : "";
      const match = raw.match(/Uncaught Error:\s*(.+?)(?:\s+at\s|\n|$)/);
      setBookmarkError(match?.[1] ?? raw ?? "Couldn't save this idea.");
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-6 pt-4">
      <div className="flex items-center gap-3">
        <div className="relative max-w-sm flex-1">
          <SearchIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 w-full rounded-md border bg-transparent pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-muted-foreground/50"
          />
        </div>

        <span
          className={`flex h-9 shrink-0 items-center rounded-full border px-3.5 text-xs font-medium ${
            newToday > 0
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              : "border-border bg-muted/40 text-muted-foreground"
          }`}
        >
          {isLoading ? "Loading…" : `${newToday} New project${newToday === 1 ? "" : "s"} added today`}
        </span>
      </div>

      {/* Category filter — counts reflect the current search, and a chip
          with nothing behind it is disabled rather than silently empty. */}
      <div className="-mt-2 flex flex-wrap items-center gap-2" role="group" aria-label="Filter projects by category">
        {CATEGORY_FILTERS.map(({ id, label }) => {
          const count = categoryCounts[id];
          const active = category === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              disabled={count === 0 && !active}
              onClick={() => setCategory(id)}
              className={`flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 ${
                active
                  ? "border-primary/40 bg-primary/5 text-foreground"
                  : "border-border bg-muted/40 text-muted-foreground hover:border-muted-foreground/40 hover:text-foreground"
              } ${count === 0 && !active ? "pointer-events-none opacity-50" : ""}`}
            >
              {label}
              <span className={active ? "text-muted-foreground" : "opacity-70"}>{count}</span>
            </button>
          );
        })}
      </div>

      {bookmarkError && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
          {bookmarkError}
        </p>
      )}

      {crawlerHealth && !crawlerHealth.healthy && crawlerHealth.notice && (
        <p
          role="status"
          className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-sm text-amber-700 dark:text-amber-400"
        >
          {crawlerHealth.notice}
        </p>
      )}

      {isLoading && (
        <>
          <p className="text-sm text-muted-foreground animate-pulse">
            Loading projects…
          </p>
          <div className="projects-grid" aria-hidden="true">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="project-card">
                <div className="project-card__image">
                  <div className="h-full w-full animate-pulse bg-[#161616]" />
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {!isLoading && (
      <div className="projects-grid">
        {filtered.map((site) => {
          const isSaved = bookmarkedUrls.has(site.url);
          let hostname = "";
          try {
            hostname = new URL(site.url).hostname;
          } catch {
            hostname = site.url.replace(/^https?:\/\//, "").split("/")[0];
          }
          const faviconUrl = `https://www.google.com/s2/favicons?domain=${hostname}&sz=128`;
          return (
            <div
              key={site.url}
              className="project-card"
              onPointerLeave={(e) => {
                // Touch pointers fire "leave" on lift-off, which would close the
                // menu immediately after it is tapped. Only reset for a real
                // mouse leaving the card.
                if (e.pointerType !== "mouse") return;
                const active = document.activeElement;
                if (active instanceof HTMLElement && e.currentTarget.contains(active)) {
                  active.blur();
                }
                setRevealedCard((current) => (current === site.url ? null : current));
              }}
            >
              <div className="project-card__image">
                {site.image ? (
                  <img
                    src={site.image}
                    alt={site.title || ""}
                    className="project-card__img"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = "none";
                      const placeholder = (e.target as HTMLImageElement).nextElementSibling as HTMLElement;
                      if (placeholder) placeholder.style.display = "grid";
                    }}
                  />
                ) : null}
                <div
                  className="project-card__placeholder"
                  style={site.image ? { display: "none" } : undefined}
                >
                  <img
                    src={faviconUrl}
                    alt=""
                    className="project-card__favicon"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = "none";
                    }}
                  />
                  <span className="text-lg font-bold text-muted-foreground">
                    {site.title?.charAt(0) || "?"}
                  </span>
                </div>
                <div className="project-card__overlay">
                  <div className="project-card__overlay-content">
                    <h3 className="project-card__title">
                      {site.title || hostname}
                    </h3>
                    <button
                      type="button"
                      className="project-card__reveal"
                      aria-expanded={revealedCard === site.url}
                      aria-label={`${revealedCard === site.url ? "Hide" : "Show"} actions for ${site.title || hostname}`}
                      onClick={() =>
                        setRevealedCard((current) =>
                          current === site.url ? null : site.url
                        )
                      }
                    >
                      <MoreHorizontalIcon className="size-4" />
                    </button>
                    <div
                      className={`project-card__actions${revealedCard === site.url ? " project-card__actions--open" : ""}`}
                    >
                      <a
                        href={site.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="project-card__btn"
                      >
                        <ExternalLinkIcon className="size-3.5" />
                        View
                      </a>
                      <button
                        className={`project-card__btn ${isSaved ? "project-card__btn--active" : ""}`}
                        onClick={() => handleBookmark(site)}
                      >
                        <BookmarkIcon className="size-3.5" />
                        {isSaved ? "Saved" : "Save"}
                      </button>
                      <button
                        type="button"
                        className={`project-card__btn project-card__btn--icon${share.activeKey === site.url && share.state === "copied" ? " project-card__btn--active" : ""}`}
                        onClick={(e) => void handleShare(site.url, e.currentTarget)}
                        aria-label={`Share ${site.title || hostname}`}
                        title={
                          share.activeKey === site.url && share.state === "copied"
                            ? "Link copied"
                            : share.activeKey === site.url && share.state === "error"
                              ? "Couldn't copy link"
                              : "Share project"
                        }
                      >
                        {share.activeKey === site.url && share.state === "copied" ? (
                          <CheckIcon className="size-3.5" />
                        ) : (
                          <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="currentColor" viewBox="0 0 256 256" aria-hidden="true">
                            <path d="M237.66,106.35l-80-80A8,8,0,0,0,144,32V72.35c-25.94,2.22-54.59,14.92-78.16,34.91-28.38,24.08-46.05,55.11-49.76,87.37a12,12,0,0,0,20.68,9.58h0c11-11.71,50.14-48.74,107.24-52V192a8,8,0,0,0,13.66,5.65l80-80A8,8,0,0,0,237.66,106.35ZM160,172.69V144a8,8,0,0,0-8-8c-28.08,0-55.43,7.33-81.29,21.8a196.17,196.17,0,0,0-36.57,26.52c5.8-23.84,20.42-46.51,42.05-64.86C99.41,99.77,127.75,88,152,88a8,8,0,0,0,8-8V51.32L220.69,112Z" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      )}

      {!isLoading && filtered.length === 0 && (
        <p className="py-12 text-center text-muted-foreground text-sm">
          {search
            ? "No projects match your search."
            : "No projects in this category yet — check back after the next crawl."}
        </p>
      )}
    </div>
  );
}
