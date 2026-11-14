"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import {
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  FileCodeIcon,
  LoaderCircleIcon,
  RefreshCwIcon,
  SparklesIcon,
  WandIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MarkdownPreview } from "@/components/markdown-preview";
import { DESIGN_STYLES } from "@/lib/design-styles";
import { SPIN_AUDIENCES, SPIN_PRODUCTS } from "@/lib/spin-ideas";

type Generated = {
  style: string;
  styleName: string;
  styleMood: string;
  styleReason?: string;
  title: string;
  content: string;
  tokens: number;
};

const STAGES = [
  "Reading your idea",
  "Picking the right aesthetic",
  "Writing the design system",
  "Polishing the tokens",
];

export function LaunchKitView({
  initialProduct,
  initialAudience,
}: {
  initialProduct?: string;
  initialAudience?: string;
}) {
  const usage = useQuery(api.launchKit.myUsage);
  const kits = useQuery(api.launchKit.listKits);

  const [product, setProduct] = useState(initialProduct ?? "");
  const [audience, setAudience] = useState(initialAudience ?? "");
  const [result, setResult] = useState<Generated | null>(null);
  const [generating, setGenerating] = useState(false);
  const [stage, setStage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [forcedStyle, setForcedStyle] = useState<string | null>(null);
  // Guards against a double-click firing two generations — each one costs a
  // document from the plan's allowance.
  const inFlightRef = useRef(false);

  const exhausted =
    usage && !usage.unlimited && usage.remaining <= 0 && !generating;

  // Rotate the progress hint while the model writes.
  useEffect(() => {
    if (!generating) return;
    setStage(0);
    const timer = setInterval(() => {
      setStage((current) => Math.min(current + 1, STAGES.length - 1));
    }, 3500);
    return () => clearInterval(timer);
  }, [generating]);

  const generate = useCallback(
    async (style?: string) => {
      if (inFlightRef.current) return;

      const trimmedProduct = product.trim();
      const trimmedAudience = audience.trim();
      if (!trimmedProduct || !trimmedAudience) {
        setError("Tell us what to build and who it is for.");
        return;
      }

      inFlightRef.current = true;
      setGenerating(true);
      setError(null);
      setResult(null);

      try {
        const response = await fetch("/api/launch-kit", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            product: trimmedProduct,
            audience: trimmedAudience,
            idea: `Build a ${trimmedProduct} for ${trimmedAudience}.`,
            style,
          }),
        });

        const data = (await response.json()) as Generated & { error?: string };

        if (!response.ok) {
          throw new Error(data.error || "Couldn't generate the design document.");
        }

        setResult(data);
        setForcedStyle(null);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Couldn't generate the design document.",
        );
      } finally {
        inFlightRef.current = false;
        setGenerating(false);
      }
    },
    [audience, product],
  );

  const download = useCallback(() => {
    if (!result) return;
    const blob = new Blob([result.content], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "design.md";
    a.click();
    URL.revokeObjectURL(url);
  }, [result]);

  const copy = useCallback(async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Couldn't copy to the clipboard.");
    }
  }, [result]);

  const usageLabel = useMemo(() => {
    if (!usage) return "";
    if (usage.unlimited) return "Unlimited design documents";
    return `${usage.used} of ${usage.limit} design documents used`;
  }, [usage]);

  const history = useMemo(
    () => (kits ?? []).filter((kit) => kit.status === "ready"),
    [kits],
  );

  return (
    <div className="launch-kit">
      <header className="launch-kit__header">
        <div>
          <h1 className="launch-kit__title">Launch Kit</h1>
          <p className="launch-kit__subtitle">
            Turn an idea into a <code>design.md</code> you can hand straight to
            your coding agent.
          </p>
        </div>
        <Link href="/dashboard/spin" className="launch-kit__spin-link">
          Spin a new idea
        </Link>
      </header>

      <section className="launch-kit__idea">
        <div className="launch-kit__idea-row">
          <label className="launch-kit__field">
            <span>Build a</span>
            <Input
              value={product}
              onChange={(event) => setProduct(event.target.value)}
              placeholder="SaaS platform"
              list="launch-kit-products"
              disabled={generating}
              aria-label="What to build"
            />
          </label>
          <label className="launch-kit__field">
            <span>for</span>
            <Input
              value={audience}
              onChange={(event) => setAudience(event.target.value)}
              placeholder="indie hackers"
              list="launch-kit-audiences"
              disabled={generating}
              aria-label="Who it is for"
            />
          </label>
        </div>
        <datalist id="launch-kit-products">
          {SPIN_PRODUCTS.map((item) => (
            <option key={item} value={item} />
          ))}
        </datalist>
        <datalist id="launch-kit-audiences">
          {SPIN_AUDIENCES.map((item) => (
            <option key={item} value={item} />
          ))}
        </datalist>

        <div className="launch-kit__actions">
          <Button
            onClick={() => void generate()}
            disabled={generating || exhausted}
            className="gap-2"
          >
            {generating ? (
              <LoaderCircleIcon className="size-4 animate-spin" />
            ) : (
              <WandIcon className="size-4" />
            )}
            {generating
              ? "Generating…"
              : result
                ? "Generate again"
                : "Generate design.md"}
          </Button>

          {usageLabel && (
            <span className="launch-kit__usage" aria-live="polite">
              {usageLabel}
            </span>
          )}
        </div>

        {exhausted && (
          <div className="launch-kit__exhausted" role="status">
            <p>
              You&apos;ve used every design document on your plan for this
              period.
            </p>
            <Link href="/pricing">
              <Button size="sm" className="gap-1.5">
                <SparklesIcon className="size-3.5" />
                Upgrade for more
              </Button>
            </Link>
          </div>
        )}

        {error && (
          <p className="launch-kit__error" role="alert">
            {error}
          </p>
        )}
      </section>

      {generating && (
        <section className="launch-kit__progress" aria-live="polite">
          <div className="launch-kit__progress-head">
            <LoaderCircleIcon className="size-4 animate-spin" />
            <span>{STAGES[stage]}</span>
          </div>
          <div className="launch-kit__progress-track">
            <span
              className="launch-kit__progress-fill"
              style={{ width: `${((stage + 1) / STAGES.length) * 100}%` }}
            />
          </div>
          <p className="launch-kit__progress-hint">
            Writing a full design system — colours, type, components and
            paste-ready agent prompts. This takes a minute.
          </p>
        </section>
      )}

      {result && !generating && (
        <section className="launch-kit__result">
          <div className="launch-kit__result-head">
            <div className="launch-kit__result-meta">
              <span className="launch-kit__style-badge">
                <FileCodeIcon className="size-3.5" />
                {result.styleName} — {result.styleMood}
              </span>
              <h2 className="launch-kit__result-title">{result.title}</h2>
              {result.styleReason && (
                <p className="launch-kit__result-reason">{result.styleReason}</p>
              )}
            </div>
            <div className="launch-kit__result-actions">
              <Button size="sm" onClick={download} className="gap-1.5">
                <DownloadIcon className="size-3.5" />
                Download design.md
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => void copy()}
                className="gap-1.5"
              >
                {copied ? (
                  <CheckIcon className="size-3.5" />
                ) : (
                  <CopyIcon className="size-3.5" />
                )}
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
          </div>

          <div className="launch-kit__styles">
            <span className="launch-kit__styles-label">
              Not quite right? Regenerate in another style:
            </span>
            <div className="launch-kit__style-chips">
              {DESIGN_STYLES.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  className="launch-kit__style-chip"
                  data-active={style.id === result.style || undefined}
                  disabled={generating || exhausted}
                  onClick={() => {
                    setForcedStyle(style.id);
                    void generate(style.id);
                  }}
                >
                  {style.name}
                </button>
              ))}
            </div>
          </div>

          <div className="launch-kit__preview">
            <MarkdownPreview content={result.content} />
          </div>
        </section>
      )}

      {history.length > 0 && (
        <section className="launch-kit__history">
          <h2 className="launch-kit__history-title">Your documents</h2>
          <ul className="launch-kit__history-list">
            {history.map((kit) => (
              <li key={kit._id}>
                <button
                  type="button"
                  className="launch-kit__history-item"
                  onClick={() => {
                    setProduct(kit.product);
                    setAudience(kit.audience);
                    if (kit.content) {
                      setResult({
                        style: kit.style,
                        styleName:
                          DESIGN_STYLES.find((s) => s.id === kit.style)?.name ??
                          kit.style,
                        styleMood:
                          DESIGN_STYLES.find((s) => s.id === kit.style)?.mood ?? "",
                        styleReason: kit.styleReason ?? undefined,
                        title: kit.title ?? `${kit.product} — Design System`,
                        content: kit.content,
                        tokens: kit.tokensUsed ?? 0,
                      });
                    }
                  }}
                >
                  <RefreshCwIcon className="size-3.5 shrink-0" />
                  <span className="launch-kit__history-label">
                    {kit.title ?? kit.idea}
                  </span>
                  <span className="launch-kit__history-style">
                    {DESIGN_STYLES.find((s) => s.id === kit.style)?.name ??
                      kit.style}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
