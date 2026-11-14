"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Button, type buttonVariants } from "@/components/ui/button"
import type { VariantProps } from "class-variance-authority"

interface HighlightButtonProps
  extends React.ComponentProps<"button">,
    VariantProps<typeof buttonVariants>,
    Pick<React.ComponentProps<typeof Button>, "render" | "nativeButton"> {
  highlightColor?: string
  highlightSize?: number
  borderColor?: string
}

function HighlightButton({
  className,
  variant = "default",
  size = "default",
  highlightColor = "color-mix(in oklab, currentColor 55%, transparent)",
  highlightSize = 56,
  borderColor = "color-mix(in oklab, currentColor 58%, transparent)",
  children,
  onClick,
  ...props
}: HighlightButtonProps) {
  const buttonRef = React.useRef<HTMLButtonElement>(null)
  const [position, setPosition] = React.useState({ x: 0, y: 0 })
  const [isHovering, setIsHovering] = React.useState(false)
  const [isClicked, setIsClicked] = React.useState(false)
  const [clickPosition, setClickPosition] = React.useState({ x: 0, y: 0 })

  const handleMouseMove = React.useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (!buttonRef.current || isClicked) return
      const rect = buttonRef.current.getBoundingClientRect()
      setPosition({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      })
    },
    [isClicked]
  )

  const handleMouseEnter = React.useCallback(() => {
    setIsHovering(true)
  }, [])

  const handleMouseLeave = React.useCallback(() => {
    setIsHovering(false)
    setIsClicked(false)
  }, [])

  const handleClick = React.useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (!buttonRef.current) return
      const rect = buttonRef.current.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      setClickPosition({ x, y })
      setIsClicked(true)
      onClick?.(e)
    },
    [onClick]
  )

  return (
    <Button
      ref={buttonRef}
      variant={variant}
      size={size}
      className={cn(
        "relative overflow-hidden px-6 py-5 shadow-sm transition-[border-color,box-shadow,transform]",
        className
      )}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      style={{
        borderColor: isHovering ? borderColor : undefined,
        borderWidth: isHovering ? "1px" : undefined,
      }}
      {...props}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute rounded-full transition-opacity duration-200"
        style={{
          width: highlightSize,
          height: highlightSize,
          left: position.x - highlightSize / 2,
          top: position.y - highlightSize / 2,
          background: highlightColor,
          opacity: isHovering && !isClicked ? 1 : 0,
        }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute rounded-full transition-transform duration-300 ease-out"
        style={{
          width: highlightSize,
          height: highlightSize,
          left: clickPosition.x - highlightSize / 2,
          top: clickPosition.y - highlightSize / 2,
          background: highlightColor,
          transform: isClicked ? "scale(4)" : "scale(0)",
        }}
      />
      {children}
    </Button>
  )
}

export { HighlightButton, type HighlightButtonProps }
