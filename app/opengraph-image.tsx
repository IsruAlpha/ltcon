import { ImageResponse } from "next/og";
import geistBoldUrl from "../assets/Geist-Bold.ttf?url";
import { Shiori } from "@/components/og/shiori";

export const alt = "Land — A better way to find ideas worth building";
export const size = {
	width: 1200,
	height: 630,
};
export const contentType = "image/png";

/** Turn Vite's inlined data URI into the ArrayBuffer ImageResponse expects. */
function decodeDataUrl(dataUrl: string): ArrayBuffer {
	const comma = dataUrl.indexOf(",");
	const base64 = comma === -1 ? dataUrl : dataUrl.slice(comma + 1);
	const binary = atob(base64);
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
	return bytes.buffer;
}

// No filesystem reads: Workers cannot read files, and startup validation
// executes this module before any request arrives.
const geistBold = decodeDataUrl(geistBoldUrl);

export default async function Image() {
	return new ImageResponse(
		(
			<Shiori
				background="#faf6f1"
				brand="Land"
				brandColor="#1a1a1a"
				title="A better way to find-ideas-worth building"
				titleColor="#8b7e74"
			/>
		),
		{
			...size,
			fonts: [
				{
					name: "Geist",
					data: geistBold,
					weight: 700 as const,
					style: "normal" as const,
				},
			],
		}
	);
}
