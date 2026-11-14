"use client"

import * as React from "react"
import { useCallback, useEffect, useLayoutEffect, useRef } from "react"
import { useAnimate, useReducedMotion, type Transition } from "motion/react"

const DEFAULT_TRANSITION: Transition = {
    type: "tween",
    duration: 0.35,
    ease: [0.16, 1, 0.3, 1],
}

const ICON_TRANSITION: Transition = { duration: 0.25, ease: "easeInOut" }

const COLORS = {
    fill: "#FFFFFF",
    textColor: "#000000",
    hoverFill: "#FC731C",
    hoverTextColor: "#FFFFFF",
}

const ICON_DEFAULTS = {
    background: "#222222",
    color: "#FFFFFF",
    hoverBackground: "#FFFFFF",
    hoverColor: "#000000",
    restSymbol: "↗",
    hoverSymbol: "↗",
    size: 26,
    padding: 14,
    angle: 315,
}

const DEFAULT_FONT: React.CSSProperties = {
    fontSize: 13,
    fontWeight: 700,
    letterSpacing: "0.08em",
    lineHeight: "1.2em",
    textTransform: "uppercase",
}

const radiusFromPercent = (w: number, h: number, pct: number) =>
    (Math.min(w, h) / 2) * (Math.max(0, Math.min(100, pct)) / 100)

const useIsoLayoutEffect =
    typeof window !== "undefined" ? useLayoutEffect : useEffect

const normalizeAngle = (deg: number): number => ((deg % 360) + 360) % 360

const ARROW_ANGLES: Record<string, number> = {
    "↗": 315, "→": 0, "↘": 45, "↓": 90,
    "↙": 135, "←": 180, "↖": 225, "↑": 270,
}

const arrowAngleOf = (symbol: string): number | undefined =>
    ARROW_ANGLES[symbol.trim()]

interface LabelSlideButtonProps {
    label?: string
    href?: string
    className?: string
    font?: React.CSSProperties
    padding?: string
    rounded?: number
    icon?: {
        size?: number
        padding?: number
        background?: string
        hoverBackground?: string
        color?: string
        hoverColor?: string
        restSymbol?: string
        hoverSymbol?: string
        angle?: number
        side?: "left" | "right"
    }
    gap?: number
    style?: React.CSSProperties
}

const EMPTY_ICON: NonNullable<LabelSlideButtonProps["icon"]> = {}

export function LabelSlideButton(props: LabelSlideButtonProps) {
    const {
        label = "EXPLORE DESIGNS",
        href,
        className = "",
        font,
        padding = "14px 40px 14px 22px",
        rounded = 100,
        icon = { side: "left", size: 20, type: "symbol", angle: 315, color: "#FFFFFF", padding: 10, rounded: 100, background: "#222222", hoverColor: "#000000", hoverSymbol: "↗", restSymbol: "↗", hoverBackground: "#FFFFFF" },
        gap = 10,
        style,
    } = props

    const {
        restSymbol = ICON_DEFAULTS.restSymbol,
        hoverSymbol = ICON_DEFAULTS.hoverSymbol,
        color: iconColor = ICON_DEFAULTS.color,
        hoverColor: hoverIconColor = ICON_DEFAULTS.hoverColor,
        size: iconSizeProp = ICON_DEFAULTS.size,
        padding: iconPaddingProp = ICON_DEFAULTS.padding,
        rounded: iconRounded = 100,
        background: iconBg = ICON_DEFAULTS.background,
        hoverBackground: hoverIconBg = ICON_DEFAULTS.hoverBackground,
        angle: moveAngleProp = ICON_DEFAULTS.angle,
        side: iconSideProp,
    } = icon ?? EMPTY_ICON

    const iconPosition = iconSideProp ?? "left"

    const [scope, animate] = useAnimate()
    const labelUpRef = useRef<HTMLSpanElement>(null)
    const labelDownRef = useRef<HTMLSpanElement>(null)
    const badgeRef = useRef<HTMLSpanElement>(null)
    const iconOutRef = useRef<HTMLSpanElement>(null)
    const iconInRef = useRef<HTMLSpanElement>(null)
    const hovered = useRef(false)
    const reducedMotion = useReducedMotion()

    useIsoLayoutEffect(() => {
        const root = scope.current as HTMLElement | null
        if (!root) return
        const apply = () => {
            const w = root.offsetWidth
            const h = root.offsetHeight
            if (!w || !h) return
            root.style.borderRadius = `${radiusFromPercent(w, h, rounded)}px`
        }
        apply()
        const ro = new ResizeObserver(apply)
        ro.observe(root)
        return () => ro.disconnect()
    }, [scope, rounded, padding])

    const fontStyles = { ...DEFAULT_FONT, ...(font ?? {}) } as React.CSSProperties

    const glyphSize = Math.max(1, Math.round(iconSizeProp))
    const iconRadius = radiusFromPercent(glyphSize, glyphSize, iconRounded)
    const iconPadding = Math.max(0, Math.round(iconPaddingProp))
    const badgeSize = glyphSize + iconPadding * 2
    const badgeRadius = `${Math.max(0, Math.min(100, Math.round(iconRounded))) / 2}%`

    const moveAngle = normalizeAngle(moveAngleProp)
    const travel = (glyphSize + 2) * 1.5
    const travelX = Math.cos((moveAngle * Math.PI) / 180) * travel
    const travelY = Math.sin((moveAngle * Math.PI) / 180) * travel

    const labelExit = "-100%"
    const labelEnter = "100%"

    const opts = useCallback(
        (): Transition => (reducedMotion ? { duration: 0 } : DEFAULT_TRANSITION),
        [reducedMotion]
    )

    const apply = useCallback(
        (toHover: boolean, instant: boolean) => {
            const t: Transition = instant ? { duration: 0 } : opts()
            const it: Transition =
                instant || reducedMotion ? { duration: 0 } : ICON_TRANSITION

            const rootColors = {
                backgroundColor: toHover ? COLORS.hoverFill : COLORS.fill,
                color: toHover ? COLORS.hoverTextColor : COLORS.textColor,
            }
            const badgeColors = {
                backgroundColor: toHover ? hoverIconBg : iconBg,
                color: toHover ? hoverIconColor : iconColor,
            }

            if (instant) {
                Object.assign(scope.current?.style ?? {}, rootColors)
                Object.assign(badgeRef.current?.style ?? {}, badgeColors)
            }

            if (scope.current && !instant)
                animate(scope.current, rootColors as any, t as any)
            if (labelUpRef.current)
                animate(labelUpRef.current, { y: toHover ? labelExit : "0%" } as any, t as any)
            if (labelDownRef.current)
                animate(labelDownRef.current, { y: toHover ? "0%" : labelEnter } as any, t as any)
            if (badgeRef.current && !instant)
                animate(badgeRef.current, badgeColors as any, t as any)
            if (iconOutRef.current)
                animate(iconOutRef.current, {
                    x: toHover ? travelX : 0,
                    y: toHover ? travelY : 0,
                    opacity: toHover ? 0 : 1,
                } as any, it as any)
            if (iconInRef.current)
                animate(iconInRef.current, {
                    x: toHover ? 0 : -travelX,
                    y: toHover ? 0 : -travelY,
                    opacity: toHover ? 1 : 0,
                } as any, it as any)
        },
        [animate, scope, opts, reducedMotion, iconBg, hoverIconBg, iconColor, hoverIconColor, travelX, travelY, labelExit, labelEnter]
    )

    useIsoLayoutEffect(() => {
        if (hovered.current) return
        apply(false, true)
    }, [apply])

    const onEnter = () => {
        hovered.current = true
        apply(true, false)
    }

    const onLeave = () => {
        hovered.current = false
        apply(false, false)
        if (scope.current)
            animate(scope.current, { scale: 1 } as any, opts() as any)
    }

    const onFocus = (e: React.FocusEvent<HTMLElement>) => {
        if (e.currentTarget.matches(":focus-visible")) onEnter()
    }

    const onBlur = () => {
        if (hovered.current) onLeave()
    }

    const isLink = typeof href === "string" && href.length > 0
    const Tag: any = isLink ? "a" : "button"
    const tagProps = {
        "aria-label": label || undefined,
        ...(isLink ? { href } : { type: "button" }),
    }

    const renderIcon = (symbol: string) => {
        const arrowAngle = arrowAngleOf(symbol)
        if (arrowAngle !== undefined) {
            const rotation = arrowAngle - 315
            return (
                <svg
                    width={glyphSize}
                    height={glyphSize}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ display: "block", transform: `rotate(${rotation}deg)`, pointerEvents: "none" }}
                >
                    <path d="M7 17L17 7" />
                    <path d="M7 7h10v10" />
                </svg>
            )
        }
        return (
            <span style={{
                width: "100%", height: "100%", display: "flex", alignItems: "center",
                justifyContent: "center", fontSize: glyphSize, lineHeight: 1,
                color: "currentColor", fontFamily: "inherit", whiteSpace: "nowrap",
            }}>
                {symbol}
            </span>
        )
    }

    return (
        <Tag
            {...tagProps}
            ref={scope}
            onPointerEnter={onEnter}
            onPointerLeave={onLeave}
            onPointerCancel={onLeave}
            onFocus={onFocus}
            onBlur={onBlur}
            onPointerDown={() => scope.current && animate(scope.current, { scale: 0.97 } as any, opts() as any)}
            onPointerUp={() => scope.current && animate(scope.current, { scale: 1 } as any, opts() as any)}
            className={className}
            style={{
                display: "inline-flex",
                flexDirection: iconPosition === "left" ? "row-reverse" : "row",
                alignItems: "center",
                justifyContent: "center",
                gap: `${gap}px`,
                padding,
                textDecoration: "none",
                cursor: "pointer",
                overflow: "hidden",
                position: "relative",
                userSelect: "none",
                boxSizing: "border-box",
                willChange: "transform",
                ...fontStyles,
                minWidth: "min-content",
                minHeight: "min-content",
                ...style,
            }}
        >
            <span style={{ position: "relative", display: "inline-block", overflow: "hidden", whiteSpace: "nowrap" }}>
                <span style={{ visibility: "hidden" }}>{label}</span>
                <span ref={labelUpRef} style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {label}
                </span>
                <span ref={labelDownRef} style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", transform: `translateY(${labelEnter})` }}>
                    {label}
                </span>
            </span>

            <span
                ref={badgeRef}
                style={{
                    position: "relative",
                    flexShrink: 0,
                    width: badgeSize,
                    height: badgeSize,
                    borderRadius: badgeRadius,
                    overflow: "hidden",
                }}
            >
                <span ref={iconOutRef} style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {renderIcon(restSymbol)}
                </span>
                <span ref={iconInRef} style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", opacity: 0 }}>
                    {renderIcon(hoverSymbol)}
                </span>
            </span>
        </Tag>
    )
}
