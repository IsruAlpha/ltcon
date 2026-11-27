import Link from "next/link";
import { ExternalLinkIcon, CompassIcon } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { Footer } from "@/components/footer";

type SharedProject = {
  title: string;
  url: string;
  description: string | null;
  image: string | null;
  favicon: string | null;
};

function hostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function ProjectShareCard({ project }: { project: SharedProject }) {
  const host = hostname(project.url);
  const favicon = project.favicon || `https://www.google.com/s2/favicons?domain=${host}&sz=128`;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-6 sm:px-6 sm:py-14">
        <p className="mb-4 text-sm text-muted-foreground">
          Shared from{" "}
          <Link href="/dashboard/projects" className="text-foreground underline underline-offset-4">
            Land projects
          </Link>
        </p>

        <article className="overflow-hidden rounded-xl border bg-card shadow-sm sm:rounded-2xl">
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted sm:aspect-[16/9]">
            {project.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={project.image}
                alt={project.title}
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="grid h-full w-full place-items-center gap-3 bg-[linear-gradient(135deg,#111_0%,#1b1b1b_100%)] px-6 text-center text-muted-foreground">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={favicon} alt="" className="size-12 rounded-xl sm:size-14" />
                <span className="max-w-full truncate text-sm">{host}</span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-4 p-5 sm:gap-5 sm:p-8">
            <div className="flex items-start gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={favicon}
                alt=""
                className="mt-0.5 size-8 shrink-0 rounded-md border bg-background p-1 sm:size-9"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground sm:text-xs">
                  Project inspiration
                </p>
                <h1 className="mt-1 text-balance text-xl font-semibold tracking-tight sm:text-3xl">
                  {project.title}
                </h1>
                <p className="mt-1 truncate text-sm text-muted-foreground">{host}</p>
              </div>
            </div>

            {project.description ? (
              <p className="max-w-3xl text-sm leading-6 text-muted-foreground sm:text-base">
                {project.description}
              </p>
            ) : null}

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-3">
              <a
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-foreground px-4 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-90 sm:w-auto sm:py-2"
              >
                <ExternalLinkIcon className="size-4" />
                Visit project
              </a>
              <Link
                href="/dashboard/projects"
                className="inline-flex w-full items-center justify-center gap-2 rounded-md border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted sm:w-auto sm:py-2"
              >
                <CompassIcon className="size-4" />
                Explore more on Land
              </Link>
            </div>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
