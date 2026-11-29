"use client";

import {
  LAUNCH_FPS,
  LAUNCH_FRAMES,
  LAUNCH_HEIGHT,
  LAUNCH_WIDTH,
  ProductShowcase,
  type ProductShowcaseProps,
} from "./templates/launch-anything";

export const LAND_SHOWCASE_FPS = LAUNCH_FPS;
export const LAND_SHOWCASE_FRAMES = LAUNCH_FRAMES;
export const LAND_SHOWCASE_WIDTH = LAUNCH_WIDTH;
export const LAND_SHOWCASE_HEIGHT = LAUNCH_HEIGHT;

export const LAND_SHOWCASE_DEFAULT_PROPS: ProductShowcaseProps = {
  opening: "Good",
  subject: "ideas",
  brandUrl: "useland.space",
  accentColor: "#245744",
  logoSrc: "land",
  useDitherBackdrop: true,
  audioSrc: "/audio/land-showcase-beat.wav",
  volume: 0.9,
  content: {
    opening: "Good",
    subject: "ideas",
    ready: "deserve a ship date",
    next: "Let's build",
    action: "something real",
    proof: "300+ curated sources.\nOne AI workspace.",
    industry: "Built for builders",
    promise: "Stop searching. Start building.",
    launch: "Explore",
    shoppers: "Hand-picked. Zero noise.",
    builder: "Chat with AI to find your next build",
    builderPrompt: "Find dark SaaS landing pages with bold type for a developer tool",
    trading: "Spin for a spark.\nSave to collections.",
    loyalty: "Every great site in one place",
    loyaltyPayoff: "From idea to Launch Kit",
    integration: "Curated sources, indexed daily",
    integrations: ["Awwwards", "Godly", "Mobbin"],
    shopName: "Land",
    shopHeadline: "Ideas worth building.",
    shopDetail: "300+ sources. AI Chat, Spin & Launch Kit.",
    shopAction: "Explore Land",
    connections: "Discover. Save.\nShip your next idea.",
  },
};

export function LandProductShowcase(overrides: ProductShowcaseProps) {
  const merged: ProductShowcaseProps = {
    ...LAND_SHOWCASE_DEFAULT_PROPS,
    ...overrides,
    content: {
      ...LAND_SHOWCASE_DEFAULT_PROPS.content,
      ...overrides.content,
    },
  };

  return <ProductShowcase {...merged} />;
}
