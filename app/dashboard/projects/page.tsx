import sites from "@/public/sites.json";
import { ProjectsGrid } from "@/components/projects-grid";

export default function ProjectsPage() {
  // Curated entries have no crawl/submission timestamp — addedAt: 0 keeps them
  // at the bottom of the newest-first ordering and out of the "added today" pill.
  // Tagging each with its own URL as "source" gives every curated site its own
  // bucket, so the grid's round-robin mixes them between crawled sites instead
  // of bunching them together.
  const curated = sites.map((site) => ({ ...site, addedAt: 0, source: site.url }));
  return <ProjectsGrid sites={curated} />;
}
