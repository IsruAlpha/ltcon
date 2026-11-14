import { NextResponse } from "next/server";
import { normalizeSiteUrl } from "@/lib/site-url";

export const runtime = "nodejs";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

function mshotUrl(url: string) {
  return `https://s0.wp.com/mshots/v1/${encodeURIComponent(url)}?w=1200`;
}

function absoluteUrl(base: string, maybeRelative: string) {
  try {
    return new URL(maybeRelative, base).toString();
  } catch {
    return null;
  }
}

function extractMetaImage(html: string, pageUrl: string): string | null {
  const patterns = [
    /<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image|twitter:image:src|og:image:secure_url)["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|twitter:image|twitter:image:src|og:image:secure_url)["']/i,
    /<meta[^>]+itemprop=["']image["'][^>]+content=["']([^"']+)["']/i,
    /<link[^>]+rel=["'](?:image_src|apple-touch-icon)["'][^>]+href=["']([^"']+)["']/i,
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) {
      const resolved = absoluteUrl(pageUrl, match[1].trim());
      if (resolved && /^https?:\/\//i.test(resolved)) return resolved;
    }
  }

  // Try JSON-LD structured metadata
  const jsonLdMatch = html.match(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  if (jsonLdMatch) {
    for (const script of jsonLdMatch) {
      try {
        const content = script.replace(/<script[^>]*>/i, "").replace(/<\/script>/i, "");
        const data = JSON.parse(content);
        const img = data.image || data.logo || (Array.isArray(data.image) ? data.image[0] : null);
        const urlStr = typeof img === "string" ? img : img?.url;
        if (urlStr) {
          const resolved = absoluteUrl(pageUrl, urlStr.trim());
          if (resolved && /^https?:\/\//i.test(resolved)) return resolved;
        }
      } catch {}
    }
  }

  return null;
}

function redirectTo(url: string) {
  return NextResponse.redirect(url, {
    status: 302,
    headers: {
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawUrl = searchParams.get("url") || "";
  const forceShot = searchParams.get("fallback") === "mshot" || searchParams.get("fallback") === "thum";
  const pageUrl = normalizeSiteUrl(rawUrl);

  if (!pageUrl) {
    return new NextResponse("Invalid url", { status: 400 });
  }

  if (forceShot) {
    if (searchParams.get("fallback") === "thum") {
      return redirectTo(`https://image.thum.io/get/width/1200/crop/800/${pageUrl}`);
    }
    return redirectTo(mshotUrl(pageUrl));
  }

  // 1. Direct HTML fetch & parse (cached 24h per target URL)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(pageUrl, {
      signal: controller.signal,
      headers: {
        Accept: "text/html,application/xhtml+xml",
        "User-Agent": UA,
      },
      redirect: "follow",
      next: { revalidate: 86400 },
    });
    clearTimeout(timer);

    const html = await res.text();
    const ogImage = extractMetaImage(html.slice(0, 300_000), res.url || pageUrl);
    // No HEAD-validation round-trip: if the og:image is dead the browser's
    // onError fallback kicks in (SitePreviewImage → mshot), which is faster
    // than blocking the card on a 2.5s server-side probe.
    if (ogImage) {
      return redirectTo(ogImage);
    }
  } catch {
    // Fall through to API metadata fallback
  }

  // 2. Microlink API fallback for OG image metadata (cached 24h)
  try {
    const microRes = await fetch(
      `https://api.microlink.io?url=${encodeURIComponent(pageUrl)}`,
      { next: { revalidate: 86400 } },
    );
    if (microRes.ok) {
      const data = await microRes.json();
      const microImg = data?.data?.image?.url;
      if (microImg && /^https?:\/\//i.test(microImg)) {
        return redirectTo(microImg);
      }
    }
  } catch {
    // Fall through to live screenshot
  }

  // 3. Fallback live screenshot
  return redirectTo(mshotUrl(pageUrl));
}
