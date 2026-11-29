import { ImageResponse } from "next/og";
import { fetchQuery } from "convex/nextjs";
import { makeFunctionReference } from "convex/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const alt = "Saved ideas on Land";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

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

function clamp(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

function card(title: string, subtitle: string, lines: string[]) {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        padding: 64,
        background: "#0d0d0d",
        color: "#f5f5f5",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12, color: "#a5b4fc", fontSize: 26 }}>
        <div style={{ width: 14, height: 14, borderRadius: 999, background: "#a5b4fc" }} />
        Land · saved ideas
      </div>
      <div style={{ marginTop: 36, fontSize: 62, fontWeight: 700, letterSpacing: -2, lineHeight: 1.1 }}>
        {clamp(title, 52)}
      </div>
      <div style={{ marginTop: 16, fontSize: 27, color: "#bdbdbd" }}>{subtitle}</div>
      <div style={{ marginTop: 40, display: "flex", flexDirection: "column", gap: 16 }}>
        {lines.map((line, i) => (
          <div key={`${i}-${line}`} style={{ display: "flex", gap: 18, fontSize: 25, color: "#d4d4d4" }}>
            <div style={{ color: "#a5b4fc", fontWeight: 700 }}>{String(i + 1).padStart(2, "0")}</div>
            <div>{clamp(line, 58)}</div>
          </div>
        ))}
      </div>
      <div style={{ marginTop: "auto", fontSize: 22, color: "#a3a3a3" }}>useland.space</div>
    </div>,
    size,
  );
}

export default async function Image({ params }: { params: Promise<{ shareId: string }> }) {
  let share: SavedShare | null = null;

  try {
    const { shareId } = await params;
    share = await fetchQuery(getSavedShareRef, { shareId }).catch(() => null);
    if (!share) return card("Saved ideas on Land", "A curated list from Land", []);

    const titles = share.items.slice(0, 3).map((item) => item.title || "An idea worth exploring");
    return card(
      `${share.ownerName}'s taste`,
      `${share.items.length} project${share.items.length === 1 ? "" : "s"} curated on Land`,
      titles,
    );
  } catch {
    return card(
      share ? `${share.ownerName}'s saved ideas` : "Saved ideas on Land",
      "A curated list from Land",
      [],
    );
  }
}
