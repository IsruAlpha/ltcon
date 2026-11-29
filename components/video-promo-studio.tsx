"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Player, type PlayerRef } from "@remotion/player";
import {
  Check,
  Copy,
  Download,
  Film,
  Loader2,
  Maximize2,
  Music,
  Play,
  RotateCcw,
  Scissors,
  Share2,
  Sparkles,
  Terminal,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  LAND_LAUNCH_DEFAULT_PROPS,
  LAND_LAUNCH_FPS,
  LAND_LAUNCH_FRAMES,
  LAND_THEME_PRESETS,
  LAND_VIDEO_FORMATS,
  LandLaunchVideo,
  type LandThemePresetId,
  type SocialAspectRatio,
} from "@/components/remocn/land-launch-video";
import {
  LAND_SHOWCASE_DEFAULT_PROPS,
  LAND_SHOWCASE_FPS,
  LAND_SHOWCASE_FRAMES,
  LAND_SHOWCASE_HEIGHT,
  LAND_SHOWCASE_WIDTH,
  LandProductShowcase,
} from "@/components/remocn/land-product-showcase";
import {
  brandGuidelinesTimeline,
  type AudioCutSegment,
} from "@/components/remocn/templates/brand-guidelines";
import {
  launchTimeline,
  type ProductShowcaseProps,
} from "@/components/remocn/templates/launch-anything";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const SOCIAL_CAPTIONS = [
  {
    platform: "X / Twitter",
    copy: `Stop searching, start building.\n\nIntroducing Land — AI-powered project idea discovery across 300+ curated design & product sources (Awwwards, Dribbble, Typewolf, Godly & more).\n\nDescribe your skills, match with ideas worth building, and ship faster.`,
  },
  {
    platform: "LinkedIn",
    copy: `Finding your next great project idea shouldn't take weeks of tab-hopping.\n\nWe built Land to bring 300+ curated design galleries and sources into one AI workspace. Chat with AI, match ideas to your stack, and export your Launch Kit.\n\nWatch our launch film and try Land today at useland.space.`,
  },
  {
    platform: "Instagram / TikTok / Shorts",
    copy: `300+ curated sources. 1 AI workspace.\n\nDescribe your skills and find your next build in seconds with Land (useland.space). #buildinpublic #webdesign #devtools #ai`,
  },
] as const;

const RENDER_COMPOSITION_IDS: Record<SocialAspectRatio, string> = {
  "16:9": "LandLaunchLandscape",
  "1:1": "LandLaunchSquare",
  "9:16": "LandLaunchVertical",
};

const DEFAULT_AUDIO_CUT: AudioCutSegment = {
  id: "cut-1",
  videoFromFrame: 0,
  videoToFrame: LAND_LAUNCH_FRAMES,
  audioStartSec: 0,
};

function formatMinSec(totalSec: number) {
  const mins = Math.floor(totalSec / 60);
  const secs = (totalSec % 60).toFixed(1).padStart(4, "0");
  return `${mins}:${secs}`;
}

export function VideoPromoStudio() {
  const playerRef = useRef<PlayerRef>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const [activeVideo, setActiveVideo] = useState<"showcase" | "launch">("showcase");
  const [aspectRatio, setAspectRatio] = useState<SocialAspectRatio>("16:9");
  const [presetId, setPresetId] = useState<LandThemePresetId>("vermilion");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [customAudioUrl, setCustomAudioUrl] = useState<string | null>(null);
  const [customAudioName, setCustomAudioName] = useState<string | null>(null);
  const [audioCuts, setAudioCuts] = useState<AudioCutSegment[]>([DEFAULT_AUDIO_CUT]);

  // Client-side MP4 rendering state
  const [isRendering, setIsRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);
  const [renderError, setRenderError] = useState<string | null>(null);
  const renderAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      if (customAudioUrl) URL.revokeObjectURL(customAudioUrl);
    };
  }, [customAudioUrl]);

  /**
   * Renders the 16:9 composition in the browser with WebCodecs and downloads
   * the resulting MP4. No server render farm or pre-baked file required —
   * each click encodes a fresh file from the exact props on screen.
   */
  const handleDownloadMp4 = async () => {
    if (isRendering) return;
    setIsRendering(true);
    setRenderProgress(0);
    setRenderError(null);

    const controller = new AbortController();
    renderAbortRef.current = controller;

    try {
      const { canRenderMediaOnWeb, renderMediaOnWeb } = await import(
        "@remotion/web-renderer"
      );

      const landscape = LAND_VIDEO_FORMATS["16:9"];
      const renderConfig = {
        container: "mp4" as const,
        videoCodec: "h264" as const,
        audioCodec: "aac" as const,
        width: landscape.width,
        height: landscape.height,
      };

      let support = await canRenderMediaOnWeb({
        ...renderConfig,
        audioCodec: undefined,
      });
      let muted = false;

      // A few browsers can encode H.264 but not AAC. Rather than blocking the
      // download entirely, retry silently and tell the user why.
      if (!support.canRender) {
        const audioOnlyFailure = support.issues.every(
          (issue) =>
            issue.severity !== "error" ||
            issue.type === "audio-codec-unsupported",
        );
        if (audioOnlyFailure) {
          muted = true;
          support = await canRenderMediaOnWeb({
            ...renderConfig,
            audioCodec: null,
            muted: true,
          });
        }
      }

      if (!support.canRender) {
        const reasons = support.issues
          .filter((issue) => issue.severity === "error")
          .map((issue) => issue.message);
        throw new Error(
          reasons.length
            ? `MP4 rendering not supported in this browser: ${reasons.join("; ")}`
            : "MP4 rendering is not supported in this browser. Try Chrome or Edge.",
        );
      }

      const isShowcase = activeVideo === "showcase";
      const { getBlob } = isShowcase
        ? await renderMediaOnWeb({
            composition: {
              id: "LandProductShowcase",
              component: LandProductShowcase,
              durationInFrames: LAND_SHOWCASE_FRAMES,
              fps: LAND_SHOWCASE_FPS,
              width: LAND_SHOWCASE_WIDTH,
              height: LAND_SHOWCASE_HEIGHT,
            },
            inputProps: showcaseInputProps,
            container: "mp4",
            videoCodec: "h264",
            audioCodec: muted ? null : "aac",
            muted,
            outputTarget: "arraybuffer",
            signal: controller.signal,
            onProgress: ({ progress }) => setRenderProgress(progress),
          })
        : await renderMediaOnWeb({
            composition: {
              id: RENDER_COMPOSITION_IDS["16:9"],
              component: LandLaunchVideo,
              durationInFrames: LAND_LAUNCH_FRAMES,
              fps: LAND_LAUNCH_FPS,
              width: landscape.width,
              height: landscape.height,
            },
            inputProps: {
              ...LAND_LAUNCH_DEFAULT_PROPS,
              aspectRatio: "16:9",
              accentColor: preset.accentColor,
              theme: preset.theme,
              audioSrc: customAudioUrl ?? LAND_LAUNCH_DEFAULT_PROPS.audioSrc,
              audioCuts: customAudioUrl ? audioCuts : undefined,
            },
            container: "mp4",
            videoCodec: "h264",
            audioCodec: muted ? null : "aac",
            muted,
            outputTarget: "arraybuffer",
            signal: controller.signal,
            onProgress: ({ progress }) => setRenderProgress(progress),
          });

      const blob = await getBlob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = isShowcase ? "land-showcase-16x9.mp4" : "land-launch-16x9.mp4";
      document.body.appendChild(link);
      link.click();
      link.remove();
      // Give the browser time to start the download before freeing the blob.
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } catch (error) {
      if (controller.signal.aborted) {
        setRenderError("Render cancelled.");
      } else {
        setRenderError(
          error instanceof Error
            ? error.message
            : "Could not render the video in this browser.",
        );
      }
    } finally {
      renderAbortRef.current = null;
      setIsRendering(false);
      setRenderProgress(0);
    }
  };

  const format = LAND_VIDEO_FORMATS[aspectRatio];
  const preset = LAND_THEME_PRESETS[presetId];

  const inputProps = useMemo(
    () => ({
      ...LAND_LAUNCH_DEFAULT_PROPS,
      aspectRatio,
      accentColor: preset.accentColor,
      theme: preset.theme,
      audioSrc: customAudioUrl ?? LAND_LAUNCH_DEFAULT_PROPS.audioSrc,
      audioCuts: customAudioUrl ? audioCuts : undefined,
    }),
    [aspectRatio, preset, customAudioUrl, audioCuts],
  );

  const splitAtPlayhead = () => {
    const rawFrame = playerRef.current?.getCurrentFrame() ?? Math.round(LAND_LAUNCH_FRAMES / 2);
    const splitFrame = Math.max(30, Math.min(LAND_LAUNCH_FRAMES - 30, Math.round(rawFrame)));
    setAudioCuts((prev) => {
      const targetIdx = prev.findIndex(
        (c) => splitFrame > c.videoFromFrame + 15 && splitFrame < c.videoToFrame - 15,
      );
      if (targetIdx === -1) return prev;
      const target = prev[targetIdx];
      const elapsedSec = (splitFrame - target.videoFromFrame) / LAND_LAUNCH_FPS;
      const firstHalf: AudioCutSegment = {
        ...target,
        videoToFrame: splitFrame,
      };
      const secondHalf: AudioCutSegment = {
        id: `cut-${Date.now()}`,
        videoFromFrame: splitFrame,
        videoToFrame: target.videoToFrame,
        audioStartSec: Number((target.audioStartSec + elapsedSec).toFixed(1)),
      };
      return [
        ...prev.slice(0, targetIdx),
        firstHalf,
        secondHalf,
        ...prev.slice(targetIdx + 1),
      ];
    });
  };

  const updateCutAudioStart = (id: string, audioStartSec: number) => {
    setAudioCuts((prev) =>
      prev.map((c) => (c.id === id ? { ...c, audioStartSec: Math.max(0, audioStartSec) } : c)),
    );
  };

  const removeCut = (id: string) => {
    setAudioCuts((prev) => {
      if (prev.length <= 1) return prev;
      const idx = prev.findIndex((c) => c.id === id);
      if (idx === -1) return prev;
      const removed = prev[idx];
      const next = prev.filter((c) => c.id !== id);
      if (idx > 0) {
        next[idx - 1] = { ...next[idx - 1], videoToFrame: removed.videoToFrame };
      } else {
        next[0] = { ...next[0], videoFromFrame: removed.videoFromFrame };
      }
      return next;
    });
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      // Clipboard API may be unavailable in non-secure contexts
    }
  };

  const handleShareLink = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "/video";
    await handleCopy("share-url", url);
  };

  const seekToScene = (frame: number) => {
    playerRef.current?.seekTo(frame);
    playerRef.current?.play();
  };

  const showcaseInputProps: ProductShowcaseProps = useMemo(
    () => ({
      ...LAND_SHOWCASE_DEFAULT_PROPS,
      accentColor: presetId === "cobalt" ? "#2563EB" : presetId === "monochrome" ? "#18181B" : "#245744",
      audioSrc: customAudioUrl ?? LAND_SHOWCASE_DEFAULT_PROPS.audioSrc,
    }),
    [presetId, customAudioUrl],
  );

  const renderCommand =
    activeVideo === "showcase"
      ? `npx remotion render remotion/index.ts LandProductShowcase out/land-showcase-16x9.mp4`
      : `npx remotion render remotion/index.ts ${RENDER_COMPOSITION_IDS[aspectRatio]} out/land-launch-${aspectRatio.replace(":", "x")}.mp4`;

  return (
    <div className="mx-auto w-full max-w-6xl px-6 pt-28 pb-24 md:pt-32">
      {/* Header */}
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/60 px-3 py-1 text-xs font-medium text-muted-foreground">
            <Film className="size-3.5" />
            <span>
              {activeVideo === "showcase"
                ? "Product Showcase · @remocn/launch-anything"
                : "Product Launch Film · @remocn/brand-guidelines"}
            </span>
          </div>
          <h1 className="text-balance text-4xl font-semibold tracking-tight md:text-5xl">
            {activeVideo === "showcase" ? "Land Product Showcase" : "Land Launch Video"}
          </h1>
          <p className="text-balance text-base text-muted-foreground md:text-lg">
            Built programmatically in React with Remotion. Switch aspect ratios
            for X, LinkedIn, Reels, or TikTok, jump between scenes, and grab
            ready-to-post social copy below.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            size="sm"
            onClick={handleDownloadMp4}
            disabled={isRendering}
            title="Renders the video in your browser and downloads a 16:9 MP4"
          >
            {isRendering ? (
              <Loader2 className="mr-1.5 size-3.5 animate-spin" />
            ) : (
              <Download className="mr-1.5 size-3.5" />
            )}
            {isRendering
              ? `Rendering ${Math.round(renderProgress * 100)}%`
              : "Download MP4 (16:9)"}
          </Button>
          {isRendering ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => renderAbortRef.current?.abort()}
            >
              <X className="mr-1.5 size-3.5" />
              Cancel
            </Button>
          ) : null}
          <Button variant="outline" size="sm" onClick={handleShareLink}>
            {copiedKey === "share-url" ? (
              <>
                <Check className="mr-1.5 size-3.5" />
                Copied Link
              </>
            ) : (
              <>
                <Share2 className="mr-1.5 size-3.5" />
                Share Page
              </>
            )}
          </Button>
          <Link href="/signup" className={buttonVariants({ variant: "outline", size: "sm" })}>
            <Sparkles className="mr-1.5 size-3.5" />
            Try Land Free
          </Link>
        </div>
        {renderError ? (
          <p className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {renderError}
          </p>
        ) : null}
      </div>

      {/* Video Switcher */}
      <div className="mt-8 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setActiveVideo("showcase");
            setAspectRatio("16:9");
          }}
          className={`rounded-xl border px-4 py-2.5 text-left text-xs transition-colors ${
            activeVideo === "showcase"
              ? "border-foreground bg-foreground text-background"
              : "border-border/70 bg-card/50 text-foreground hover:bg-muted/60"
          }`}
        >
          <div className="font-semibold">Product Showcase (26.7s)</div>
          <div
            className={`text-[11px] ${
              activeVideo === "showcase" ? "text-background/75" : "text-muted-foreground"
            }`}
          >
            @remocn/launch-anything · Laptop &amp; Portal
          </div>
        </button>
        <button
          type="button"
          onClick={() => setActiveVideo("launch")}
          className={`rounded-xl border px-4 py-2.5 text-left text-xs transition-colors ${
            activeVideo === "launch"
              ? "border-foreground bg-foreground text-background"
              : "border-border/70 bg-card/50 text-foreground hover:bg-muted/60"
          }`}
        >
          <div className="font-semibold">Launch Film (17.9s)</div>
          <div
            className={`text-[11px] ${
              activeVideo === "launch" ? "text-background/75" : "text-muted-foreground"
            }`}
          >
            @remocn/brand-guidelines · Editorial
          </div>
        </button>
      </div>

      {/* Controls Bar */}
      <div className="mt-4 grid gap-4 rounded-2xl border border-border/70 bg-card/50 p-4 md:grid-cols-2">
        {/* Aspect Ratio Switcher */}
        <div className="space-y-2">
          <div className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Social Format
          </div>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(LAND_VIDEO_FORMATS) as SocialAspectRatio[]).map(
              (ratio) => {
                const item = LAND_VIDEO_FORMATS[ratio];
                const active = aspectRatio === ratio;
                return (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => setAspectRatio(ratio)}
                    className={`rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                      active
                        ? "border-foreground bg-foreground text-background"
                        : "border-border/70 bg-background/60 text-foreground hover:bg-muted/60"
                    }`}
                  >
                    <div className="font-semibold">{item.label}</div>
                    <div
                      className={`text-[11px] ${
                        active ? "text-background/75" : "text-muted-foreground"
                      }`}
                    >
                      {item.platforms}
                    </div>
                  </button>
                );
              },
            )}
          </div>
        </div>

        {/* Theme Switcher */}
        <div className="space-y-2">
          <div className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Visual Theme
          </div>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(LAND_THEME_PRESETS) as LandThemePresetId[]).map(
              (id) => {
                const item = LAND_THEME_PRESETS[id];
                const active = presetId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPresetId(id)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs transition-colors ${
                      active
                        ? "border-foreground bg-foreground text-background"
                        : "border-border/70 bg-background/60 text-foreground hover:bg-muted/60"
                    }`}
                  >
                    <span
                      className="size-3 rounded-full border border-black/15"
                      style={{ background: item.accentColor }}
                    />
                    <span className="font-medium">{item.name}</span>
                  </button>
                );
              },
            )}
          </div>
        </div>

        {/* Soundtrack / Experiment Audio */}
        <div className="space-y-2 md:col-span-2 border-t border-border/50 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
              <Music className="size-3.5" />
              <span>
                Soundtrack:{" "}
                <strong className="text-foreground">
                  {customAudioName ?? "Studio Launch Beat (Default)"}
                </strong>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={audioInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (customAudioUrl) URL.revokeObjectURL(customAudioUrl);
                  setCustomAudioUrl(URL.createObjectURL(file));
                  setCustomAudioName(file.name);
                  setAudioCuts([DEFAULT_AUDIO_CUT]);
                  playerRef.current?.seekTo(0);
                }}
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => audioInputRef.current?.click()}
              >
                <Upload className="mr-1.5 size-3.5" />
                Load Custom Audio (.mp3/.wav)
              </Button>
              {customAudioUrl ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    URL.revokeObjectURL(customAudioUrl);
                    setCustomAudioUrl(null);
                    setCustomAudioName(null);
                    setAudioCuts([DEFAULT_AUDIO_CUT]);
                  }}
                >
                  <RotateCcw className="mr-1.5 size-3.5" />
                  Revert to Studio Beat
                </Button>
              ) : null}
            </div>
          </div>
          {customAudioUrl ? (
            <div className="mt-3 space-y-3 rounded-xl border border-border/60 bg-background/50 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-muted-foreground">
                  <strong className="text-foreground">Audio Cut Timeline</strong> — Scrub the video to any moment, split, and jump to a different minute of your song.
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={splitAtPlayhead}>
                    <Scissors className="mr-1.5 size-3.5" />
                    Split at Playhead
                  </Button>
                  {audioCuts.length > 1 ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setAudioCuts([DEFAULT_AUDIO_CUT])}
                    >
                      Reset Cuts
                    </Button>
                  ) : null}
                </div>
              </div>

              {/* Visual proportion bar */}
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
                {audioCuts.map((cut, idx) => {
                  const widthPct =
                    ((cut.videoToFrame - cut.videoFromFrame) / LAND_LAUNCH_FRAMES) * 100;
                  return (
                    <div
                      key={cut.id}
                      style={{ width: `${widthPct}%` }}
                      className={`h-full border-r border-background/60 last:border-r-0 ${
                        idx % 2 === 0 ? "bg-foreground/80" : "bg-foreground/45"
                      }`}
                      title={`Cut ${idx + 1}: Video ${(cut.videoFromFrame / LAND_LAUNCH_FPS).toFixed(1)}s–${(cut.videoToFrame / LAND_LAUNCH_FPS).toFixed(1)}s → Track ${formatMinSec(cut.audioStartSec)}`}
                    />
                  );
                })}
              </div>

              {/* Cut rows */}
              <div className="space-y-2">
                {audioCuts.map((cut, idx) => {
                  const vFrom = (cut.videoFromFrame / LAND_LAUNCH_FPS).toFixed(1);
                  const vTo = (cut.videoToFrame / LAND_LAUNCH_FPS).toFixed(1);
                  return (
                    <div
                      key={cut.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/60 bg-card/60 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-foreground/10 px-1.5 py-0.5 font-semibold text-foreground">
                          Cut {idx + 1}
                        </span>
                        <span className="text-muted-foreground">
                          Video {vFrom}s – {vTo}s
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            playerRef.current?.seekTo(cut.videoFromFrame);
                            playerRef.current?.play();
                          }}
                          className="rounded border border-border/70 px-2 py-0.5 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          Preview
                        </button>
                      </div>

                      <div className="flex flex-1 flex-wrap items-center justify-end gap-3">
                        <span className="text-muted-foreground">
                          Play track from{" "}
                          <strong className="text-foreground">
                            {formatMinSec(cut.audioStartSec)}
                          </strong>
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={240}
                          step={0.2}
                          value={cut.audioStartSec}
                          onChange={(e) =>
                            updateCutAudioStart(cut.id, Number(e.target.value))
                          }
                          className="w-40 accent-foreground md:w-56"
                        />
                        <input
                          type="number"
                          min={0}
                          max={600}
                          step={0.5}
                          value={cut.audioStartSec}
                          onChange={(e) =>
                            updateCutAudioStart(cut.id, Number(e.target.value))
                          }
                          className="w-16 rounded border border-border/70 bg-background px-2 py-1 text-right font-mono text-[11px] text-foreground"
                          aria-label={`Cut ${idx + 1} track start seconds`}
                        />
                        <span className="text-[11px] text-muted-foreground">sec</span>
                        {audioCuts.length > 1 ? (
                          <button
                            type="button"
                            onClick={() => removeCut(cut.id)}
                            className="rounded p-1 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
                            title="Remove cut"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Player Stage */}
      <div className="mt-6 flex flex-col items-center justify-center rounded-3xl border border-border/70 bg-neutral-950/70 p-4 shadow-2xl md:p-8">
        <div
          className="w-full overflow-hidden rounded-2xl border border-white/10 shadow-2xl"
          style={{
            maxWidth:
              activeVideo === "showcase"
                ? 960
                : aspectRatio === "9:16"
                  ? 380
                  : aspectRatio === "1:1"
                    ? 560
                    : 960,
            aspectRatio:
              activeVideo === "showcase"
                ? `${LAND_SHOWCASE_WIDTH} / ${LAND_SHOWCASE_HEIGHT}`
                : `${format.width} / ${format.height}`,
          }}
        >
          {activeVideo === "showcase" ? (
            <Player
              key="showcase-player"
              ref={playerRef}
              component={LandProductShowcase}
              inputProps={showcaseInputProps}
              durationInFrames={LAND_SHOWCASE_FRAMES}
              fps={LAND_SHOWCASE_FPS}
              compositionWidth={LAND_SHOWCASE_WIDTH}
              compositionHeight={LAND_SHOWCASE_HEIGHT}
              style={{ width: "100%", height: "100%" }}
              controls
              autoPlay
              loop
              clickToPlay
            />
          ) : (
            <Player
              key="launch-player"
              ref={playerRef}
              component={LandLaunchVideo}
              inputProps={inputProps}
              durationInFrames={LAND_LAUNCH_FRAMES}
              fps={LAND_LAUNCH_FPS}
              compositionWidth={format.width}
              compositionHeight={format.height}
              style={{ width: "100%", height: "100%" }}
              controls
              autoPlay
              loop
              clickToPlay
            />
          )}
        </div>

        {/* Scene Chapters + Quick Actions */}
        <div className="mt-5 flex w-full max-w-4xl flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {activeVideo === "showcase"
              ? launchTimeline.map((scene, idx) => (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => seekToScene(scene.from + 5)}
                    className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs capitalize text-neutral-300 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <span className="mr-1 text-neutral-500">0{idx + 1}</span>
                    {scene.id}
                  </button>
                ))
              : brandGuidelinesTimeline.map((scene, idx) => (
                  <button
                    key={scene.name}
                    type="button"
                    onClick={() => seekToScene(scene.from + 10)}
                    className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-neutral-300 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <span className="mr-1 text-neutral-500">0{idx + 1}</span>
                    {scene.name}
                  </button>
                ))}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                playerRef.current?.seekTo(0);
                playerRef.current?.play();
              }}
            >
              <RotateCcw className="mr-1.5 size-3.5" />
              Replay
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => playerRef.current?.play()}
            >
              <Play className="mr-1.5 size-3.5" />
              Play
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => playerRef.current?.requestFullscreen()}
            >
              <Maximize2 className="mr-1.5 size-3.5" />
              Fullscreen
            </Button>
          </div>
        </div>
      </div>

      {/* Export / Render Command */}
      <Card className="mt-8 border-border/70 bg-card/50 p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Terminal className="size-4 text-muted-foreground" />
              <span>Export {format.label} MP4 for Social Upload</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Run this Remotion CLI command in your project to render a crisp{" "}
              {format.width}×{format.height} @ 60fps MP4:
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleCopy("render-cmd", renderCommand)}
          >
            {copiedKey === "render-cmd" ? (
              <>
                <Check className="mr-1.5 size-3.5" />
                Copied
              </>
            ) : (
              <>
                <Copy className="mr-1.5 size-3.5" />
                Copy Command
              </>
            )}
          </Button>
        </div>
        <pre className="mt-3 overflow-x-auto rounded-xl border border-border/60 bg-background/80 px-4 py-3 font-mono text-xs text-foreground">
          {renderCommand}
        </pre>
      </Card>

      {/* Social Promotion Kit */}
      <section className="mt-12 space-y-5">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight">
            Social Promotion Kit
          </h2>
          <p className="text-sm text-muted-foreground">
            Ready-to-post launch copy tailored for each social platform.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {SOCIAL_CAPTIONS.map((item) => (
            <Card
              key={item.platform}
              className="flex flex-col justify-between gap-4 border-border/70 bg-card/50 p-5"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold tracking-wide text-foreground uppercase">
                    {item.platform}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(item.platform, item.copy)}
                    className="inline-flex items-center gap-1 rounded-md border border-border/70 px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    {copiedKey === item.platform ? (
                      <>
                        <Check className="size-3" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="size-3" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
                <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {item.copy}
                </p>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
