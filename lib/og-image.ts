/**
 * Fetch a remote image and turn it into a data URI that satori/ImageResponse
 * can render inside the Worker. Anything unreachable, oversized, or not an
 * image is skipped so a single bad URL cannot break the whole OG image.
 */
export async function safeImageDataUri(
	src: string | null | undefined,
	maxBytes = 120_000,
): Promise<string | null> {
	if (!src || !/^https?:\/\//i.test(src)) return null;

	try {
		const response = await fetch(src, {
			signal: AbortSignal.timeout(5_000),
			headers: { accept: "image/avif,image/webp,image/png,image/jpeg,image/*" },
		});
		if (!response.ok) return null;

		const contentType = (response.headers.get("content-type") ?? "").split(";")[0].trim();
		if (!/^image\/(png|jpeg|webp)$/.test(contentType)) return null;

		const buffer = await response.arrayBuffer();
		if (buffer.byteLength === 0 || buffer.byteLength > maxBytes) return null;

		const bytes = new Uint8Array(buffer);
		let binary = "";
		for (const byte of bytes) binary += String.fromCharCode(byte);
		return `data:${contentType};base64,${btoa(binary)}`;
	} catch {
		return null;
	}
}
