/**
 * Provider-free scraping for the crawler.
 *
 * The crawler used to depend on a single paid, metered service (Webclaw) for
 * every single page fetch. When that subscription lapses or its credits run
 * out, the API answers `402` to every request and the whole pipeline goes
 * dark — no seed pages, no candidate sites, no new projects, and (before this
 * file existed) not even an error on the dashboard.
 *
 * Everything in here does the same job with nothing but `fetch`, so the
 * crawler keeps discovering sites even when the paid provider is gone.
 * It is intentionally dependency-free: no HTML parser, no headless browser.
 */

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

const DEFAULT_TIMEOUT_MS = 15_000;
const DEFAULT_MAX_BYTES = 2_500_000;

/** Files that are never "a site we want to show". */
const ASSET_EXT =
  /\.(png|jpe?g|gif|webp|svg|ico|css|js|mjs|json|xml|pdf|zip|mp4|webm|mov|mp3|wav|woff2?|ttf|eot)(\?.*)?$/i;

export type FetchedPage = {
  ok: boolean;
  /** Final URL after redirects — this is what we publish. */
  url: string;
  status?: number;
  html?: string;
  reason?: string;
};

/**
 * Fetches a page and returns its HTML, following redirects. The body is read
 * with a hard byte cap so a huge page can't blow the action's memory/time
 * budget, and non-HTML responses are rejected outright (they are never
 * gallery pages).
 *
 * Transient network failures (the connection resets mid-flight) are retried
 * once — Convex's fetch layer occasionally hands back `EBUSY`/`ECONNRESET`
 * for perfectly healthy hosts, and losing a whole gallery over that would
 * be silly.
 */
export async function fetchPage(
  url: string,
  options: { timeoutMs?: number; maxBytes?: number; retries?: number } = {},
): Promise<FetchedPage> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
  const retries = options.retries ?? 1;

  let last: FetchedPage = { ok: false, url, reason: "unreachable" };

  for (let attempt = 0; attempt <= retries; attempt++) {
    last = await fetchOnce(url, timeoutMs, maxBytes);
    if (last.ok || !isTransient(last.reason) || attempt === retries) return last;
    await sleep(400 * (attempt + 1));
  }

  return last;
}

/** Network-level hiccups worth one more attempt. */
function isTransient(reason: string | undefined): boolean {
  if (!reason) return false;
  return /^(EBUSY|ECONNRESET|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN|EPIPE|UND_ERR_SOCKET|TimeoutError)$/i.test(
    reason,
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchOnce(
  url: string,
  timeoutMs: number,
  maxBytes: number,
): Promise<FetchedPage> {
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        "user-agent": BROWSER_UA,
        accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,text/plain;q=0.8,*/*;q=0.5",
        "accept-language": "en-US,en;q=0.9",
      },
    });

    const contentType = res.headers.get("content-type") ?? "";

    if (!res.ok) {
      await cancelBody(res);
      return {
        ok: false,
        url: res.url || url,
        status: res.status,
        reason: `HTTP ${res.status}`,
      };
    }

    if (contentType && !/text\/html|text\/plain|application\/xhtml/i.test(contentType)) {
      await cancelBody(res);
      return {
        ok: false,
        url: res.url || url,
        status: res.status,
        reason: `unsupported content type "${contentType.split(";")[0]}"`,
      };
    }

    const html = await readCapped(res, maxBytes);
    return { ok: true, url: res.url || url, status: res.status, html };
  } catch (error) {
    const cause = (error as { cause?: { code?: string } })?.cause;
    return {
      ok: false,
      url,
      reason: cause?.code ?? (error as Error)?.name ?? "unreachable",
    };
  }
}

async function cancelBody(res: Response): Promise<void> {
  if (!res.body) return;
  try {
    await res.body.cancel();
  } catch {
    // Body already consumed / connection closed — nothing to do.
  }
}

/** Reads at most `maxBytes` of the response body, then cancels the rest. */
async function readCapped(res: Response, maxBytes: number): Promise<string> {
  const body = res.body;
  if (!body) return await res.text();

  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (total < maxBytes) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      chunks.push(value);
      total += value.byteLength;
    }
  } finally {
    try {
      await reader.cancel();
    } catch {
      // Ignore — we already have what we need.
    }
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return new TextDecoder("utf-8").decode(merged);
}

const HREF_RE =
  /<a\b[^>]*?\shref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi;

/**
 * Every outbound http(s) link in an HTML document, resolved against the page
 * URL. Works on server-rendered gallery pages, which is what every seed we
 * crawl is.
 */
export function extractOutboundLinks(html: string, baseUrl: string): string[] {
  const urls = new Set<string>();

  for (const match of html.matchAll(HREF_RE)) {
    const raw = (match[1] ?? match[2] ?? match[3] ?? "").trim();
    if (!raw) continue;
    if (raw.startsWith("#")) continue;
    if (/^(javascript|mailto|tel|sms|data):/i.test(raw)) continue;

    let resolved: URL;
    try {
      resolved = new URL(raw, baseUrl);
    } catch {
      continue;
    }
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") {
      continue;
    }
    resolved.hash = "";
    if (ASSET_EXT.test(resolved.pathname)) continue;

    urls.add(resolved.toString());
  }

  return [...urls];
}

const TITLE_RE = /<title[^>]*>([\s\S]{0,600}?)<\/title>/i;
const META_TAG_RE = /<meta\b[^>]*>/gi;
const ATTR_RE = /([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;

export type PageMeta = {
  title?: string;
  description?: string;
  image?: string;
};

/**
 * Title / description / preview image from the document head. Reads
 * `og:` and `twitter:` first (what a shared link looks like), then falls back
 * to the plain `<title>` and `<meta name="description">`.
 */
export function extractPageMeta(html: string, baseUrl?: string): PageMeta {
  const metas = new Map<string, string>();

  for (const tag of html.matchAll(META_TAG_RE)) {
    const attrs = parseAttrs(tag[0]);
    const key = (attrs.property ?? attrs.name ?? "").toLowerCase().trim();
    const content = (attrs.content ?? "").trim();
    if (!key || !content) continue;
    if (!metas.has(key)) metas.set(key, content);
  }

  const titleTag = TITLE_RE.exec(html)?.[1] ?? "";

  const title = firstOf(
    metas.get("og:title"),
    metas.get("twitter:title"),
    titleTag,
  );
  const description = firstOf(
    metas.get("og:description"),
    metas.get("twitter:description"),
    metas.get("description"),
  );
  const rawImage = firstOf(
    metas.get("og:image"),
    metas.get("og:image:url"),
    metas.get("twitter:image"),
    metas.get("twitter:image:src"),
  );

  let image: string | undefined;
  if (rawImage) {
    const decoded = decodeEntities(rawImage);
    if (baseUrl) {
      try {
        image = new URL(decoded, baseUrl).toString();
      } catch {
        image = decoded;
      }
    } else {
      image = decoded;
    }
    if (!/^https?:\/\//i.test(image)) image = undefined;
  }

  const meta: PageMeta = {};
  const cleanTitle = title ? decodeEntities(title).replace(/\s+/g, " ").trim() : "";
  if (cleanTitle) meta.title = cleanTitle;
  const cleanDescription = description
    ? decodeEntities(description).replace(/\s+/g, " ").trim()
    : "";
  if (cleanDescription) meta.description = cleanDescription;
  if (image) meta.image = image;

  return meta;
}

function firstOf(...values: (string | undefined)[]): string | undefined {
  for (const value of values) {
    if (value && value.trim()) return value.trim();
  }
  return undefined;
}

function parseAttrs(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  for (const match of tag.matchAll(ATTR_RE)) {
    const key = (match[1] ?? "").toLowerCase();
    const value = match[2] ?? match[3] ?? match[4] ?? "";
    if (!key) continue;
    if (!(key in attrs)) attrs[key] = value;
  }
  return attrs;
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&apos;": "'",
  "&#39;": "'",
  "&nbsp;": " ",
  "&mdash;": "—",
  "&ndash;": "–",
  "&hellip;": "…",
  "&amp;amp;": "&",
};

/** Decodes the handful of HTML entities that show up in titles/descriptions. */
export function decodeEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => safeCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => safeCodePoint(parseInt(dec, 10)))
    .replace(/&[a-z]+;/gi, (entity) => ENTITIES[entity.toLowerCase()] ?? entity);
}

function safeCodePoint(code: number): string {
  if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) return "";
  try {
    return String.fromCodePoint(code);
  } catch {
    return "";
  }
}
