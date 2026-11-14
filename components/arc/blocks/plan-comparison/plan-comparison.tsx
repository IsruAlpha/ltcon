"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { animate, AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import { Button } from "../../button/button";
import SegmentedControl from "../../segmented-control/segmented-control";
import { Switch } from "../../switch/switch";
import { motionTokens } from "../../lib/motion-tokens";
import styles from "./plan-comparison.module.css";

export type PlanCurrency = "usd" | "etb";

export interface PlanComparisonPlan {
  id: string;
  name: string;
  tagline: string;
  /** Monthly price in USD and in Ethiopian Birr. */
  price: { usd: number; etb: number };
  /** Label on the plan's button, e.g. "Get started" or "Upgrade". */
  cta: string;
}

export interface PlanComparisonFeature {
  label: string;
  /** Value per plan id. "Included" and "Not included" get special styling. */
  values: Record<string, string>;
  /** Same on every plan — hidden when "differences only" is on. */
  shared?: boolean;
}

type Feature = PlanComparisonFeature;

/** Land's plans. Swap these (or pass `plans`) to rebrand the block. */
const defaultPlans: PlanComparisonPlan[] = [
  { id: "hobby", name: "Hobby", tagline: "For personal projects", price: { usd: 0, etb: 0 }, cta: "Get started" },
  { id: "pro", name: "Pro", tagline: "For professional use", price: { usd: 9, etb: 1449 }, cta: "Upgrade" },
  { id: "scale", name: "Scale", tagline: "For high-volume apps", price: { usd: 29, etb: 4669 }, cta: "Upgrade" },
];

const defaultFeatures: Feature[] = [
  { label: "Chat tokens / month", values: { hobby: "100,000", pro: "1,000,000", scale: "5,000,000" } },
  { label: "Saved ideas", values: { hobby: "10", pro: "15", scale: "Unlimited" } },
  { label: "Project submissions / month", values: { hobby: "1", pro: "5", scale: "15" } },
  { label: "Daily spins", values: { hobby: "3", pro: "7", scale: "Unlimited" } },
  { label: "design.md documents / month", values: { hobby: "2", pro: "6", scale: "Unlimited" } },
  { label: "New AI models first", values: { hobby: "Not included", pro: "Not included", scale: "Included" } },
  { label: "Export saved ideas (CSV)", values: { hobby: "Not included", pro: "Not included", scale: "Included" } },
  { label: "Team seats", values: { hobby: "Not included", pro: "Not included", scale: "Up to 3" } },
  { label: "Support", values: { hobby: "Community", pro: "Priority", scale: "Priority" }, shared: false },
];

function Value({ text }: { text: string }) {
  if (text === "Included") return <span className={styles.included}><Check size={16} strokeWidth={1.75} aria-hidden="true" />Included</span>;
  return <span className={text === "Not included" ? styles.unavailable : undefined}>{text}</span>;
}

function AnimatedNumber({ value }: { value: number }) {
  const reduce = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(value);
  const previousValue = useRef(value);

  useEffect(() => {
    if (reduce) {
      previousValue.current = value;
      return;
    }

    const controls = animate(previousValue.current, value, {
      duration: motionTokens.duration.standard,
      ease: [...motionTokens.ease.enter],
      onUpdate: (latest) => setDisplayValue(Math.round(latest)),
    });

    previousValue.current = value;
    return () => controls.stop();
  }, [reduce, value]);

  return <>{reduce ? value : displayValue}</>;
}

export interface PlanComparisonProps {
  plans?: PlanComparisonPlan[];
  features?: Feature[];
  /** Controlled currency. The block shows the toggle when `onCurrencyChange` is passed. */
  currency?: PlanCurrency;
  onCurrencyChange?: (currency: PlanCurrency) => void;
  /** Called when a plan's button is pressed. */
  onSelectPlan?: (planId: string) => void;
  /** Plan the signed-in user is on, shown as "Current plan". */
  currentPlanId?: string;
  className?: string;
}

export function PlanComparison({
  plans = defaultPlans,
  features = defaultFeatures,
  currency = "usd",
  onCurrencyChange,
  onSelectPlan,
  currentPlanId,
  className,
}: PlanComparisonProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [differencesOnly, setDifferencesOnly] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const rootRef = useRef<HTMLElement>(null);
  const [size, setSize] = useState<"lg" | "md" | "sm" | "xs">("lg");
  useLayoutEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const measure = (width: number) => setSize(width <= 340 ? "xs" : width <= 540 ? "sm" : width <= 720 ? "md" : "lg");
    measure(node.getBoundingClientRect().width);
    const observer = new ResizeObserver(([entry]) => { if (entry) measure(entry.contentRect.width); });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const visibleFeatures = differencesOnly ? features.filter((feature) => !feature.shared) : features;

  return <section ref={rootRef} className={[styles.comparison, className].filter(Boolean).join(" ")} data-size={size} aria-labelledby={`${id}-title`}>
    <div className={styles.intro}>
      <div><h2 id={`${id}-title`}>Pick the plan that fits</h2><p>Only the details that change between plans. Switch currency to see what you would pay.</p></div>
      <div className={styles.billing}>
        <SegmentedControl
          label="Currency"
          value={currency}
          onValueChange={(value) => onCurrencyChange?.(value as PlanCurrency)}
          options={[{ value: "usd", label: "USD ($)" }, { value: "etb", label: "ETB (Birr)" }]}
        />
        <small>{currency === "etb" ? "Billed monthly, pay via Telebirr" : "Billed monthly, pay by card"}</small>
      </div>
    </div>

    <div className={styles.filter}>
      <div><h3>Compare plans</h3><span className={styles.featureCount}><AnimatedNumber value={visibleFeatures.length} /> of {features.length} features</span></div>
      <Switch checked={differencesOnly} onCheckedChange={setDifferencesOnly} label="Show differences only" />
    </div>

    <div className={styles.matrix} role="table" aria-label="Plan comparison">
      <div className={styles.planHeader} role="row">
        <div className={styles.featureHeader} role="columnheader">What changes</div>
        {plans.map((plan) => (
          <div key={plan.id} className={`${styles.planCell} ${selected === plan.id ? styles.planSelected : ""}`} role="columnheader" aria-label={`${plan.name} plan`}>
            <div className={styles.planTop}>
              <h3>{plan.name}</h3>
              <span>{plan.tagline}</span>
            </div>
            <div className={styles.price}>
              <span className={styles.priceValue} aria-live="polite" aria-atomic="true">
                {currency === "usd" && <span className={styles.pricePrefix}>$</span>}
                <AnimatedNumber value={plan.price[currency]} />
                {currency === "etb" && <span className={styles.priceSuffix}> Birr</span>}
              </span>
              <span className={styles.pricePeriod}>per month</span>
            </div>
            <Button
              type="button"
              variant={selected === plan.id ? "primary" : "secondary"}
              className={styles.selectButton}
              aria-pressed={selected === plan.id}
              disabled={currentPlanId === plan.id}
              onClick={() => {
                setSelected((current) => (current === plan.id ? null : plan.id));
                onSelectPlan?.(plan.id);
              }}
            >
              {currentPlanId === plan.id ? "Current plan" : plan.cta}
            </Button>
            {selected === plan.id && <motion.span className={styles.selectedRail} layoutId={`${id}-selected-rail`} transition={reduce ? { duration: 0 } : motionTokens.spring.responsive} aria-hidden="true" />}
          </div>
        ))}
      </div>

      <div className={styles.rows} role="rowgroup">
        <AnimatePresence initial={false}>
          {visibleFeatures.map((feature) => (
            <motion.div key={feature.label} className={styles.featureRow} role="row" initial={reduce ? false : { height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={reduce ? undefined : { height: 0, opacity: 0, transition: { height: motionTokens.spring.smooth, opacity: { duration: motionTokens.duration.fast } } }} transition={reduce ? { duration: 0 } : { height: motionTokens.spring.smooth, opacity: { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter], delay: .04 } }}>
              <div className={styles.featureName} role="rowheader">{feature.label}</div>
              {plans.map((plan) => (
                <div key={plan.id} className={`${styles.featureValue} ${selected === plan.id ? styles.valueSelected : ""}`} role="cell">
                  <span className={styles.mobilePlan}>{plan.name}</span>
                  <Value text={feature.values[plan.id] ?? "—"} />
                </div>
              ))}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>

    <div className={styles.footer}>
      <span>{currency === "etb" ? "Prices in Ethiopian Birr per month. Pay via Telebirr." : "Prices in USD per month."}</span>
      <p className={styles.srOnly} role="status" aria-live="polite">{selected ? `${plans.find((p) => p.id === selected)?.name ?? selected} selected` : ""}</p>
    </div>
  </section>;
}

export default PlanComparison;
