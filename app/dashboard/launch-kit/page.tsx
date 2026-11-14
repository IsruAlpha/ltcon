import { LaunchKitView } from "@/components/launch-kit-view";

/**
 * The Launch Kit workspace.
 *
 * The Spin page sends the user here with the idea it landed on, so the
 * `product` and `audience` arrive pre-filled. A raw `idea` string is also
 * accepted so the page can be linked to from anywhere.
 */
export default async function LaunchKitPage({
  searchParams,
}: {
  searchParams: Promise<{
    product?: string;
    audience?: string;
    idea?: string;
  }>;
}) {
  const params = await searchParams;

  let product = params.product?.trim() ?? "";
  let audience = params.audience?.trim() ?? "";

  // "Build a SaaS platform for indie hackers." → product + audience.
  if (!product && !audience && params.idea) {
    const match = params.idea
      .trim()
      .match(/^build\s+a\s+(.+?)\s+for\s+(.+?)[.!?]?$/i);
    if (match) {
      product = match[1].trim();
      audience = match[2].trim();
    }
  }

  return <LaunchKitView initialProduct={product} initialAudience={audience} />;
}
