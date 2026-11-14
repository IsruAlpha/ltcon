import React from "react"

export { Figma, Webflow, Notion, Sketch, Vercel, Svelte, Github } from "@aliimam/logos"

type IconProps = { size?: number; className?: string }

export function DribbbleIcon({ size = 24, className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="currentColor">
      <path d="M12 24C5.385 24 0 18.615 0 12S5.385 0 12 0s12 5.385 12 12-5.385 12-12 12zm10.12-10.358c-.35-.11-3.17-.953-6.384-.438 1.34 3.684 1.887 6.684 1.992 7.308a10.174 10.174 4.392 0 0 0 4.392-6.87zm-6.115 7.808c-.153-.9-.75-4.032-2.19-7.77l-.066.02c-5.79 2.015-7.86 6.025-8.04 6.4a10.143 10.143 0 0 0 6.29 2.166c1.42 0 2.77-.29 4.006-.816zm-11.62-2.58c.232-.4 3.045-5.055 8.332-6.765.135-.045.27-.084.405-.12-.26-.585-.54-1.167-.832-1.74C7.17 11.775 2.206 11.71 1.756 11.7l-.004.312c0 2.633.998 5.037 2.634 6.855zm-2.42-8.955c.46.008 4.683.026 9.477-1.248A65.473 65.473 0 0 0 7.337 4.96c-3.193 1.848-5.148 5.166-5.148 5.166a10.13 10.13 0 0 0 3.098-5.674zM1.84 15.41c.143-.01 4.426-.052 8.776-2.015.924-1.05 1.757-2.18 2.496-3.39C8.472 11.62 3.9 11.52 1.5 11.5l-.002.312c0 3.177 1.24 6.105 3.268 8.22l.074-.022zM10.384 1.17c2.364 1.14 4.34 3.31 5.15 6.06 3.57-1.33 5.1-3.38 5.25-3.57A10.142 10.142 0 0 0 12 1.86c-.87 0-1.72.1-2.54.29l.924-.98zM20.94 6.6c-.21.285-1.89 2.478-5.67 3.99.24.49.47.985.68 1.486.075.18.15.36.222.53 3.41-.43 6.8.26 7.14.33-.02-2.42-.88-4.64-2.37-6.34z"/>
    </svg>
  )
}

export function AwwwardsIcon({ size = 24, className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="currentColor">
      <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.568 17.568H6.432V6.432h11.136v11.136zM8.208 9.84h7.584v1.008H8.208V9.84zm0 2.496h7.584v1.008H8.208v-1.008z"/>
    </svg>
  )
}

export function TypewolfIcon({ size = 24, className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="currentColor">
      <path d="M4 4h16v2H4V4zm0 4h12v2H4V8zm2 4h16v2H6v-2zm-2 4h12v2H4v-2z"/>
    </svg>
  )
}

export function GodlyIcon({ size = 24, className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
    </svg>
  )
}

export function ScreenlaneIcon({ size = 24, className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="3" width="20" height="14" rx="2"/>
      <path d="M8 21h8M12 17v4"/>
    </svg>
  )
}

export function CollectUIIcon({ size = 24, className = "" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
    </svg>
  )
}
