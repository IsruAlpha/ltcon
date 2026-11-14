export function normalizeSiteUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function sitePreviewSrc(url: string, fallback?: "mshot" | "thum") {
  const params = new URLSearchParams({ url });
  if (fallback) params.set("fallback", fallback);
  return `/api/preview?${params.toString()}`;
}

export function siteFaviconSrc(url: string) {
  const normalized = normalizeSiteUrl(url);
  if (!normalized) return null;
  const host = new URL(normalized).hostname;
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`;
}
