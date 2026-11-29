import { ImageResponse } from "next/og";
import { fetchQuery } from "convex/nextjs";
import { makeFunctionReference } from "convex/server";
import sites from "@/public/sites.json";
import { decodeProjectShareId } from "@/lib/project-share";
import { safeImageDataUri } from "@/lib/og-image";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const alt = "Project preview on Land";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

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

type SharedProject = {
  title: string;
  url: string;
  description: string | null;
  image: string | null;
};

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
    };
  }

  return {
    title: hostname(decodedUrl),
    url: decodedUrl,
    description: "Discover this project on Land.",
    image: null,
  };
}

function clamp(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

export default async function Image({
  params,
}: {
  params: Promise<{ shareId: string }>;
}) {
  const { shareId } = await params;
  const project = await resolveProject(shareId);

  if (!project) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#0b0b0b",
            color: "#f5f5f5",
            fontSize: 48,
          }}
        >
          Project not found
        </div>
      ),
      size,
    );
  }

  const host = hostname(project.url);
  const title = clamp(project.title || host, 72);
  const description = clamp(
    project.description || `A project worth checking out, shared from Land.`,
    150,
  );
  const previewImage = await safeImageDataUri(project.image, 200_000);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "linear-gradient(135deg, #090909 0%, #141414 55%, #0d0d0d 100%)",
          color: "#f5f5f5",
          padding: "48px",
          position: "relative",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(circle at top left, rgba(99,102,241,0.22), transparent 35%), radial-gradient(circle at bottom right, rgba(255,255,255,0.08), transparent 30%)",
          }}
        />

        <div
          style={{
            display: "flex",
            width: "100%",
            height: "100%",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: 28,
            overflow: "hidden",
            background: "rgba(255,255,255,0.03)",
            boxShadow: "0 30px 80px rgba(0,0,0,0.45)",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              width: "46%",
              padding: "42px",
              borderRight: "1px solid rgba(255,255,255,0.08)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 999,
                  background: "#a5b4fc",
                  boxShadow: "0 0 0 6px rgba(165,180,252,0.16)",
                }}
              />
              <div style={{ fontSize: 24, color: "#d4d4d4", letterSpacing: -0.5 }}>
                Land
              </div>
              <div
                style={{
                  marginLeft: "auto",
                  fontSize: 16,
                  color: "#a3a3a3",
                  border: "1px solid rgba(255,255,255,0.12)",
                  padding: "8px 12px",
                  borderRadius: 999,
                }}
              >
                Project share
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div
                style={{
                  display: "flex",
                  fontSize: 18,
                  color: "#a5b4fc",
                  textTransform: "uppercase",
                  letterSpacing: 2,
                }}
              >
                Discovered on Land
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: 54,
                  lineHeight: 1.08,
                  letterSpacing: -2,
                  fontWeight: 700,
                  maxHeight: 240,
                  overflow: "hidden",
                }}
              >
                {title}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: 24,
                  lineHeight: 1.4,
                  color: "#bdbdbd",
                  maxHeight: 136,
                  overflow: "hidden",
                }}
              >
                {description}
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10, color: "#a3a3a3", fontSize: 22 }}>
              <div
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 999,
                  background: "#737373",
                }}
              />
              <div>{host}</div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              width: "54%",
              padding: "28px",
              background: "linear-gradient(180deg, rgba(255,255,255,0.03), rgba(255,255,255,0.01))",
            }}
          >
            <div
              style={{
                display: "flex",
                width: "100%",
                height: "100%",
                borderRadius: 20,
                overflow: "hidden",
                border: "1px solid rgba(255,255,255,0.08)",
                background: "#171717",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {previewImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewImage}
                  alt={title}
                  width="592"
                  height="518"
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 18,
                    background: "linear-gradient(135deg, #171717 0%, #222 100%)",
                    color: "#d4d4d4",
                  }}
                >
                  <div style={{ fontSize: 72, fontWeight: 700, letterSpacing: -3 }}>
                    {(project.title || host).charAt(0).toUpperCase()}
                  </div>
                  <div style={{ fontSize: 28, color: "#a3a3a3" }}>{host}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
