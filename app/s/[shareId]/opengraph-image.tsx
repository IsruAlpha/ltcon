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

export default async function Image({ params }: { params: Promise<{ shareId: string }> }) {
  const { shareId } = await params;
  const share = await fetchQuery(getSavedShareRef, { shareId }).catch(() => null);

  if (!share) {
    return new ImageResponse(
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0b0b0b", color: "#fff", fontSize: 48 }}>
        Saved list not found
      </div>,
      size,
    );
  }

  const items = share.items.slice(0, 6);
  const tiles = [...items];
  while (tiles.length < 6) tiles.push({ title: "More ideas on Land", url: "", description: null, image: null, favicon: null });

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        padding: 42,
        background: "linear-gradient(135deg,#090909 0%,#141414 55%,#0d0d0d 100%)",
        color: "#f5f5f5",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at top left, rgba(99,102,241,.22), transparent 35%), radial-gradient(circle at bottom right, rgba(255,255,255,.08), transparent 30%)" }} />
      <div style={{ display: "flex", width: "100%", height: "100%", gap: 28, position: "relative" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "36%", padding: "16px 4px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, color: "#d4d4d4", fontSize: 24 }}>
            <div style={{ width: 12, height: 12, borderRadius: 999, background: "#a5b4fc", boxShadow: "0 0 0 6px rgba(165,180,252,.16)" }} />
            Land
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ fontSize: 18, color: "#a5b4fc", textTransform: "uppercase", letterSpacing: 2 }}>Saved ideas</div>
            <div style={{ fontSize: 54, lineHeight: 1.06, letterSpacing: -2, fontWeight: 700 }}>{clamp(`${share.ownerName}'s taste`, 48)}</div>
            <div style={{ fontSize: 24, lineHeight: 1.4, color: "#bdbdbd" }}>
              {share.items.length} project{share.items.length === 1 ? "" : "s"} curated on Land.
            </div>
          </div>
          <div style={{ fontSize: 20, color: "#a3a3a3" }}>land.dev / saved ideas</div>
        </div>

        <div style={{ display: "flex", width: "64%", flexWrap: "wrap", gap: 14, alignContent: "center" }}>
          {tiles.map((item, i) => (
            <div
              key={`${item.url}-${i}`}
              style={{
                display: "flex",
                width: "calc(50% - 7px)",
                height: 164,
                borderRadius: 18,
                overflow: "hidden",
                border: "1px solid rgba(255,255,255,.08)",
                background: "#171717",
                position: "relative",
              }}
            >
              {item.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.image} alt={item.title} width="360" height="164" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              ) : (
                <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg,#171717,#222)", color: "#d4d4d4", fontSize: 28, fontWeight: 600, padding: 20, textAlign: "center" }}>
                  {clamp(item.title, 28)}
                </div>
              )}
              <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(0,0,0,.72), rgba(0,0,0,0) 55%)" }} />
              <div style={{ position: "absolute", left: 14, right: 14, bottom: 12, fontSize: 18, fontWeight: 600, color: "#f5f5f5" }}>
                {clamp(item.title, 34)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>,
    size,
  );
}
