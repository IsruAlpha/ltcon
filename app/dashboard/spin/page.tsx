"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { playThunk, scheduleReelSound } from "@/lib/reel-sound";
import { SPIN_AUDIENCES, SPIN_PRODUCTS } from "@/lib/spin-ideas";

const PRODUCTS = SPIN_PRODUCTS;
const AUDIENCES = SPIN_AUDIENCES;

const EXPO_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";

const pick = (items: string[]) => items[Math.floor(Math.random() * items.length)];

function setLanded(strip: HTMLDivElement, word: string) {
  const cell = document.createElement("div");
  cell.textContent = word;
  cell.classList.add("landed");
  strip.replaceChildren(cell);
}

function spinReel(
  strip: HTMLDivElement,
  words: string[],
  target: string,
  filler: number,
  duration: number,
  finale: boolean
): Promise<void> {
  const current = strip.lastElementChild?.textContent ?? "?";
  const sequence = [current];
  for (let i = 0; i < filler; i++) sequence.push(pick(words));
  sequence.push(target);

  strip.style.transition = "none";
  strip.style.transform = "translateY(0)";
  strip.replaceChildren(
    ...sequence.map((word) => {
      const cell = document.createElement("div");
      cell.textContent = word;
      return cell;
    })
  );
  strip.classList.remove("settling");
  strip.classList.add("spinning");
  strip.getBoundingClientRect();

  const lineH = strip.firstElementChild?.getBoundingClientRect().height ?? 0;
  strip.style.transition = `transform ${duration}ms ${EXPO_OUT}`;
  strip.style.transform = `translateY(-${(sequence.length - 1) * lineH}px)`;
  scheduleReelSound(sequence.length - 1, duration, finale);

  const settleTimer = setTimeout(() => {
    strip.classList.remove("spinning");
    strip.classList.add("settling");
  }, duration * 0.45);

  return new Promise((resolve) => {
    setTimeout(() => {
      clearTimeout(settleTimer);
      strip.lastElementChild?.classList.add("landed");
      resolve();
    }, duration);
  });
}

export default function SpinPage() {
  const router = useRouter();
  const productStripRef = useRef<HTMLDivElement>(null);
  const audienceStripRef = useRef<HTMLDivElement>(null);
  const spinningRef = useRef(false);
  const ideaRef = useRef<{ product: string; audience: string } | null>(null);

  const [spinning, setSpinning] = useState(false);
  const [idea, setIdea] = useState<{ product: string; audience: string } | null>(
    null
  );
  const [status, setStatus] = useState("");

  const spinUsage = useQuery(api.spins.mySpinUsage);
  const recordSpin = useMutation(api.spins.recordSpin);
  const spinsLeft = spinUsage
    ? spinUsage.limit === Number.POSITIVE_INFINITY
      ? "Unlimited spins"
      : `${spinUsage.remaining} spin${spinUsage.remaining === 1 ? "" : "s"} left today`
    : "";

  const spin = useCallback(async () => {
    if (spinningRef.current) return;

    // Spend a spin before the reels animate, so a used-up
    // allowance stops the animation instead of running after it.
    try {
      await recordSpin({});
    } catch (err) {
      const raw = err instanceof Error ? err.message : "";
      const match = raw.match(/Uncaught Error:\s*(.+?)(?:\s+at\s|\n|$)/);
      setStatus(match?.[1] ?? raw ?? "Couldn't spin right now.");
      return;
    }

    spinningRef.current = true;
    setSpinning(true);
    ideaRef.current = null;
    setIdea(null);
    setStatus("");

    const product = pick(PRODUCTS);
    const audience = pick(AUDIENCES);
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const productStrip = productStripRef.current;
    const audienceStrip = audienceStripRef.current;

    if (reduceMotion || !productStrip || !audienceStrip) {
      if (productStrip) setLanded(productStrip, product);
      if (audienceStrip) setLanded(audienceStrip, audience);
      playThunk();
    } else {
      await Promise.all([
        spinReel(productStrip, PRODUCTS, product, 26, 3500, false),
        spinReel(audienceStrip, AUDIENCES, audience, 44, 5000, true),
      ]);
    }

    const landed = { product, audience };
    ideaRef.current = landed;
    setIdea(landed);
    setStatus(`build a ${product} for ${audience}`);
    spinningRef.current = false;
    setSpinning(false);
  }, [recordSpin]);

  const buildIt = useCallback(() => {
    const current = ideaRef.current;
    if (!current || spinningRef.current) return;
    playThunk();
    // "Build it" opens the Launch Kit, where the idea becomes a `design.md`
    // the user can hand to their own coding agent.
    const params = new URLSearchParams({
      product: current.product,
      audience: current.audience,
    });
    router.push(`/dashboard/launch-kit?${params.toString()}`);
  }, [router]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (
        target instanceof HTMLButtonElement ||
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable
      ) {
        return;
      }
      if (event.code === "Space") {
        event.preventDefault();
        void spin();
      } else if (event.code === "Enter") {
        event.preventDefault();
        if (idea) buildIt();
        else void spin();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [spin, buildIt, idea]);

  return (
    <div className="spin">
      <div className="spin__stage">
        <div
          className="spin__sentence"
          role="button"
          tabIndex={0}
          aria-label="Spin for a new app idea"
          aria-busy={spinning}
          onClick={() => void spin()}
        >
          <span className="spin__connector">build a</span>
          <div className="spin__reel">
            <div className="spin__strip" ref={productStripRef}>
              <div>?</div>
            </div>
          </div>
          <span className="spin__connector">for</span>
          <div className="spin__reel">
            <div className="spin__strip" ref={audienceStripRef}>
              <div>?</div>
            </div>
          </div>
        </div>

        <div className="spin__actions">
          {idea && !spinning && (
            <Button className="spin__cta" onClick={buildIt}>
              build it ▸
            </Button>
          )}
          <Button
            className="spin__again"
            variant="outline"
            disabled={spinning}
            onClick={() => void spin()}
          >
            {idea ? "spin again" : "spin"}
          </Button>
        </div>
      </div>

      <div className="spin__footer">
        <span className="spin__hints">
          {idea ? (
            <>
              <kbd className="spin__kbd">space</kbd>spin again{" "}
              <kbd className="spin__kbd">enter</kbd>build it
            </>
          ) : (
            <>
              <kbd className="spin__kbd">space</kbd>to spin
            </>
          )}
        </span>
        <span className="spin__status" aria-live="polite">
          {status}
        </span>
        {spinsLeft && (
          <span className="spin__status">{spinsLeft}</span>
        )}
      </div>
    </div>
  );
}
