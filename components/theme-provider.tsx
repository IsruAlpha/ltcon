"use client"

import { createContext, useContext, useEffect, useState } from "react"

type Theme = "dark" | "light"

const ThemeContext = createContext<{
  theme: Theme
  toggle: () => void
}>({ theme: "dark", toggle: () => {} })

export function useTheme() {
  return useContext(ThemeContext)
}

function readStoredTheme(): Theme {
  if (typeof window === "undefined") return "dark"
  return localStorage.getItem("theme") === "light" ? "light" : "dark"
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(readStoredTheme)

  useEffect(() => {
    const root = document.documentElement
    const isLight = theme === "light"
    root.classList.toggle("light", isLight)
    root.classList.toggle("dark", !isLight)
    root.dataset.theme = theme
    localStorage.setItem("theme", theme)
  }, [theme])

  function toggle() {
    setTheme((t) => (t === "light" ? "dark" : "light"))
  }

  return (
    <ThemeContext.Provider value={{ theme, toggle }}>
      {children}
    </ThemeContext.Provider>
  )
}
