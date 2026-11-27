import { brandGuidelinesMedia } from "./assets";

export const brandGuidelinesTheme = {
  ink: "#242321",
  accent: "#A64B38",
  stone: "#D6CFC4",
  paper: "#F5F1E9",
};

export const brandGuidelinesContent = {
  brandName: "Form Study",
  openingTagline: "Made with purpose.",
  guidelinesLabel: "Brand guidelines",
  collageTitle: "Objects for everyday living.",
  collectionLabel: "Material studies / No. 01",
  footer: "A fictional identity. Made to be yours.",
};

export const brandGuidelinesPhrases = [
  "Material matters.",
  "Keep it simple.",
  "Find your form.",
  "Quiet by design.",
  "Make space.",
  "Feel the texture.",
  "Shape the everyday.",
  "Made with purpose.",
];
export const brandGuidelinesClosingWords = ["Make", "Ideas", "Real."];

export type BrandGuidelinesContent = typeof brandGuidelinesContent;
export type BrandGuidelinesTheme = typeof brandGuidelinesTheme;
export type BrandGuidelinesPhotos = typeof brandGuidelinesMedia;
export type AudioCutSegment = {
  id: string;
  videoFromFrame: number;
  videoToFrame: number;
  audioStartSec: number;
};

export type BrandGuidelinesProps = {
  brandName?: string;
  accentColor?: string;
  content?: Partial<BrandGuidelinesContent>;
  theme?: Partial<BrandGuidelinesTheme>;
  /** Eight slots: two typed specimens, followed by six quick style cuts. */
  phrases?: string[];
  /** Optional 8 bottom labels (one per phrase) to override font specimen labels. */
  phraseCaptions?: string[];
  /** Optional 4 labels for the sliding palette panels (defaults to hex codes). */
  paletteLabels?: [string, string, string, string];
  /** Optional domain/source badges for the 3 collage photo slots. */
  photoLabels?: Partial<BrandGuidelinesPhotos>;
  /** Optional 5 unique website screenshots + labels for the 5 collage photo plates. */
  siteShowcase?: Array<{ src: string; label: string }>;
  /** Three individually animated closing words. */
  closingWords?: string[];
  photos?: Partial<BrandGuidelinesPhotos>;
  /** A transparent mark suitable for both light and dark backgrounds. */
  logoSrc?: string;
  audioSrc?: string;
  audioStartFromSec?: number;
  audioCuts?: AudioCutSegment[];
  volume?: number;
  reducedMotion?: boolean;
};

function withDefaults<T extends Record<string, string>>(
  defaults: T,
  overrides?: Partial<T>,
): T {
  return Object.fromEntries(
    Object.entries(defaults).map(([key, value]) => [
      key,
      overrides?.[key]?.trim() || value,
    ]),
  ) as T;
}

export function resolveBrandGuidelinesProps(props: BrandGuidelinesProps) {
  const content = withDefaults(brandGuidelinesContent, props.content);
  const theme = withDefaults(brandGuidelinesTheme, props.theme);
  if (props.brandName?.trim()) content.brandName = props.brandName.trim();
  if (props.accentColor?.trim()) theme.accent = props.accentColor.trim();
  return {
    content,
    theme,
    phrases: brandGuidelinesPhrases.map(
      (text, i) => props.phrases?.[i]?.trim() || text,
    ),
    phraseCaptions: props.phraseCaptions?.map((text) => text.trim()),
    paletteLabels: props.paletteLabels,
    photoLabels: props.photoLabels,
    siteShowcase: props.siteShowcase,
    closingWords: brandGuidelinesClosingWords.map(
      (text, i) => props.closingWords?.[i]?.trim() || text,
    ),
    photos: withDefaults(brandGuidelinesMedia, props.photos),
    logoSrc: props.logoSrc?.trim() || undefined,
    reducedMotion: props.reducedMotion ?? false,
  };
}

export type BrandGuidelinesScene = ReturnType<
  typeof resolveBrandGuidelinesProps
>;
export type SceneProps = { scene: BrandGuidelinesScene; frame: number };
