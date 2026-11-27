import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * "Shiori" — the Open Graph card design used for social link previews.
 *
 * Server-only: the `logo` path (e.g. "/og/logo.png") is resolved against the
 * project's `public/` folder and embedded as a data URI, since ImageResponse
 * (satori) can only load images from data URIs or absolute URLs.
 */
export interface ShioriProps {
	background: string;
	brand: string;
	brandColor: string;
	/** Path under `public/`, such as "/og/logo.png". */
	logo: string;
	title: string;
	titleColor: string;
}

const logoCache = new Map<string, string>();

function resolveLogo(src: string): string {
	if (src.startsWith("data:") || /^https?:\/\//.test(src)) return src;
	const cached = logoCache.get(src);
	if (cached) return cached;
	const relative = src.replace(/^\/+/, "");
	const data = readFileSync(join(process.cwd(), "public", relative)).toString("base64");
	const uri = `data:image/png;base64,${data}`;
	logoCache.set(src, uri);
	return uri;
}

export function Shiori({ background, brand, brandColor, logo, title, titleColor }: ShioriProps) {
	return (
		<div
			style={{
				width: "100%",
				height: "100%",
				background,
				position: "relative",
				display: "flex",
				fontFamily: "Geist",
				fontWeight: 700,
			}}
		>
			{/* Satori renders this image directly; next/image is not available in ImageResponse. */}
			{/* eslint-disable-next-line @next/next/no-img-element */}
			<img
				src={resolveLogo(logo)}
				width={48}
				height={48}
				alt=""
				style={{ position: "absolute", left: 84, top: 84 }}
			/>
			<div
				style={{
					position: "absolute",
					left: 60,
					top: 321,
					display: "flex",
					flexDirection: "row",
					alignItems: "flex-start",
				}}
			>
				<div
					style={{
						color: brandColor,
						fontSize: 65,
						lineHeight: 1.26,
						letterSpacing: "-2.6px",
						width: 245,
					}}
				>
					{brand}
				</div>
				<div
					style={{
						color: titleColor,
						fontSize: 65,
						lineHeight: 1.26,
						letterSpacing: "-2.6px",
						width: 560,
					}}
				>
					{title}
				</div>
			</div>
		</div>
	);
}
