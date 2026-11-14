import { NextResponse } from "next/server";
import sites from "@/public/sites.json";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.toLowerCase() || "";

  let results: any[];

  if (!q) {
    results = shuffle(sites).slice(0, 12);
  } else {
    const matched = sites.filter(
      (site: any) =>
        site.title?.toLowerCase().includes(q) ||
        site.description?.toLowerCase().includes(q) ||
        site.url?.toLowerCase().includes(q)
    );
    // If we have matches, shuffle them; if not, return random samples
    results = matched.length > 0
      ? shuffle(matched)
      : shuffle(sites).slice(0, 6);
  }

  return NextResponse.json(results);
}
