import logoSrc from "@/public/og/logo.png?url";

/**
 * "Shiori" — the Open Graph card design used for social link previews.
 *
 * The logo is imported as an inlined data URI so ImageResponse (satori) can
 * render it inside the Worker, where there is no filesystem to read from.
 */
export interface ShioriProps {
	background: string;
	brand: string;
	brandColor: string;
	title: string;
	titleColor: string;
}

export function Shiori({ background, brand, brandColor, title, titleColor }: ShioriProps) {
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
				src={logoSrc}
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
