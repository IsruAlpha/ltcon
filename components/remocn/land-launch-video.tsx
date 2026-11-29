"use client";

import { AbsoluteFill, useVideoConfig } from "remotion";
import {
  BrandGuidelines,
  BRAND_GUIDELINES_FPS,
  BRAND_GUIDELINES_FRAMES,
  type BrandGuidelinesProps,
} from "./templates/brand-guidelines";

export type SocialAspectRatio = "16:9" | "1:1" | "9:16";

export type LandThemePresetId = "vermilion" | "cobalt" | "monochrome";

export type LandThemePreset = {
  id: LandThemePresetId;
  name: string;
  description: string;
  accentColor: string;
  theme: {
    ink: string;
    accent: string;
    stone: string;
    paper: string;
  };
};

export const LAND_THEME_PRESETS: Record<LandThemePresetId, LandThemePreset> = {
  vermilion: {
    id: "vermilion",
    name: "Editorial Vermilion",
    description: "Warm paper with bold architectural vermilion",
    accentColor: "#D94E34",
    theme: {
      ink: "#161615",
      accent: "#D94E34",
      stone: "#D8D3C8",
      paper: "#F5F1E9",
    },
  },
  cobalt: {
    id: "cobalt",
    name: "Electric Cobalt",
    description: "Crisp studio white with high-contrast cobalt blue",
    accentColor: "#2563EB",
    theme: {
      ink: "#111113",
      accent: "#2563EB",
      stone: "#D4D7DF",
      paper: "#F6F7FA",
    },
  },
  monochrome: {
    id: "monochrome",
    name: "Midnight Mono",
    description: "Pure editorial ink, stone, and warm alabaster",
    accentColor: "#18181B",
    theme: {
      ink: "#0F0F10",
      accent: "#18181B",
      stone: "#D4D4D8",
      paper: "#FAFAFA",
    },
  },
};

export const LAND_VIDEO_FORMATS: Record<
  SocialAspectRatio,
  {
    id: SocialAspectRatio;
    label: string;
    platforms: string;
    width: number;
    height: number;
  }
> = {
  "16:9": {
    id: "16:9",
    label: "16:9 Widescreen",
    platforms: "X / YouTube / Product Hunt",
    width: 1920,
    height: 1080,
  },
  "1:1": {
    id: "1:1",
    label: "1:1 Square",
    platforms: "LinkedIn / Instagram Feed",
    width: 1080,
    height: 1080,
  },
  "9:16": {
    id: "9:16",
    label: "9:16 Vertical",
    platforms: "Reels / TikTok / Shorts",
    width: 1080,
    height: 1920,
  },
};

export const LAND_LAUNCH_DEFAULT_PROPS: BrandGuidelinesProps = {
  brandName: "Land",
  accentColor: LAND_THEME_PRESETS.vermilion.accentColor,
  theme: LAND_THEME_PRESETS.vermilion.theme,
  content: {
    brandName: "Land",
    openingTagline: "Find your next idea.",
    guidelinesLabel: "LAND IDEAS WORTH BUILDING",
    collageTitle: "300+ curated sources. One AI workspace.",
    collectionLabel: "Discover / Save / Ship",
    footer: "Stop searching, start building.",
  },
  paletteLabels: [
    "AI CHAT",
    "SPIN",
    "SAVED IDEAS",
    "LAUNCH KIT",
  ],
  phrases: [
    "Stop searching.",
    "Start building.",
    "300+ curated sources.",
    "Spin for a spark.",
    "Chat with AI.",
    "Match your skills.",
    "Generate Launch Kit.",
    "Ship your next idea.",
  ],
  phraseCaptions: [
    "Tired of 47 open tabs?",
    "Describe your stack · Match in seconds",
    "Awwwards · Godly · Mobbin · Cosmos",
    "Feeling stuck? Spin a random build",
    "Tell Land what you want to ship",
    "Tailored to your exact stack & taste",
    "Save ideas · Export your Launch Kit",
    "Built for indie hackers & designers",
  ],
  closingWords: ["Discover.", "Build.", "Ship."],
  audioSrc: "/audio/land-launch-beat.wav",
  volume: 0.9,
  siteShowcase: [
    {
      src: "/previews/raycast.png",
      label: "raycast.com",
    },
    {
      src: "/previews/framer.png",
      label: "framer.com",
    },
    {
      src: "/previews/vercel.png",
      label: "vercel.com",
    },
    {
      src: "/previews/linear.png",
      label: "linear.app",
    },
    {
      src: "/previews/resend.png",
      label: "resend.com",
    },
  ],
  photos: {
    ceramics: "/previews/linear.png",
    materials: "/previews/raycast.png",
    chair: "/previews/resend.png",
  },
  photoLabels: {
    ceramics: "linear.app",
    materials: "raycast.com",
    chair: "resend.com",
  },
};

export const LAND_LAUNCH_FPS = BRAND_GUIDELINES_FPS;
export const LAND_LAUNCH_FRAMES = BRAND_GUIDELINES_FRAMES;

export type LandLaunchVideoProps = BrandGuidelinesProps & {
  aspectRatio?: SocialAspectRatio;
};

/**
 * Land product launch video composition powered by @remocn/brand-guidelines.
 * In 1:1 and 9:16 social formats, frames the 16:9 master stage with editorial
 * top & bottom brand bars so vertical/square social feeds feel native.
 */
export function LandLaunchVideo({
  aspectRatio = "16:9",
  ...overrides
}: LandLaunchVideoProps) {
  const { width, height } = useVideoConfig();
  const isFramedSocial = aspectRatio !== "16:9" || width !== height * (16 / 9);

  const mergedProps: BrandGuidelinesProps = {
    ...LAND_LAUNCH_DEFAULT_PROPS,
    ...overrides,
    content: {
      ...LAND_LAUNCH_DEFAULT_PROPS.content,
      ...overrides.content,
    },
    theme: {
      ...LAND_LAUNCH_DEFAULT_PROPS.theme,
      ...overrides.theme,
    },
    photos: {
      ...LAND_LAUNCH_DEFAULT_PROPS.photos,
      ...overrides.photos,
    },
    photoLabels: {
      ...LAND_LAUNCH_DEFAULT_PROPS.photoLabels,
      ...overrides.photoLabels,
    },
  };

  const paper = mergedProps.theme?.paper ?? "#F5F1E9";
  const ink = mergedProps.theme?.ink ?? "#161615";
  const accent = mergedProps.accentColor ?? mergedProps.theme?.accent ?? "#D94E34";

  if (!isFramedSocial) {
    return <BrandGuidelines {...mergedProps} />;
  }

  return (
    <AbsoluteFill
      style={{
        background: paper,
        color: ink,
        fontFamily: '"Manrope", sans-serif',
      }}
    >
      <BrandGuidelines {...mergedProps} />

      {/* Top editorial bar for square/vertical social feeds */}
      <div
        style={{
          position: "absolute",
          top: aspectRatio === "9:16" ? 120 : 42,
          left: 56,
          right: 56,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontFamily: '"Inter", sans-serif',
          fontSize: aspectRatio === "9:16" ? 26 : 20,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          opacity: 0.72,
          zIndex: 10,
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 12, fontWeight: 600 }}>
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: "50%",
              background: accent,
              display: "inline-block",
            }}
          />
          Land — AI Idea Discovery
        </span>
        <span>300+ Curated Sources</span>
      </div>

      {/* Bottom social CTA bar */}
      <div
        style={{
          position: "absolute",
          bottom: aspectRatio === "9:16" ? 120 : 42,
          left: 56,
          right: 56,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontFamily: '"Inter", sans-serif',
          fontSize: aspectRatio === "9:16" ? 26 : 20,
          opacity: 0.72,
          zIndex: 10,
        }}
      >
        <span>Awwwards · Dribbble · Typewolf · Godly</span>
        <span style={{ fontWeight: 600, color: accent }}>Stop searching. Start building.</span>
      </div>
    </AbsoluteFill>
  );
}
