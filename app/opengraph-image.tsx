import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Shiori } from "@/components/og/shiori";

export const alt = "Land — A better way to find ideas worth building";
export const size = {
	width: 1200,
	height: 630,
};
export const contentType = "image/png";

const geistBold = await readFile(join(process.cwd(), "assets/Geist-Bold.ttf"));

export default async function Image() {
	return new ImageResponse(
		(
			<Shiori
				background="#faf6f1"
				brand="Land"
				brandColor="#1a1a1a"
				logo="/og/logo.png"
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
