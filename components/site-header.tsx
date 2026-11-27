"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Menu, X } from "lucide-react"
import { ExpandingSearch, type ExpandingSearchItem } from "@/components/arc/expanding-search/expanding-search"
import { ContrastIcon, type ContrastIconHandle } from "@/components/ui/contrast"
import { useTheme } from "@/components/theme-provider"
import { UserMenu } from "@/components/user-menu"
import { FrameButton } from "@/components/evil-buttons/frame-button"
import { HighlightButton } from "@/components/evil-buttons/highlight-button"
import { authClient } from "@/lib/auth-client"
import { playSound } from "@/lib/sound-engine"
import { chipLay2Sound } from "@/lib/chip-lay-2"

const navigation = ["Features", "Solution", "Pricing", "About", "Contact"]

const navHref = (item: string) => {
  if (item === "Features") return "/#features"
  if (item === "Solution") return "/#solution"
  if (item === "Pricing") return "/pricing"
  if (item === "About") return "/about"
  if (item === "Contact") return "/contact"
  return `#${item.toLowerCase()}`
}

const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
  if (href.startsWith("/#")) {
    e.preventDefault()
    const id = href.slice(2)
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: "smooth" })
    } else {
      window.location.href = href
    }
  }
}

type Site = {
  title: string | null
  url: string
  description: string | null
  favicon: string | null
  image: string | null
}

function toItem(site: Site): ExpandingSearchItem {
  return {
    id: site.url,
    title: site.title || site.url,
    meta: site.description || undefined,
    keywords: [site.url],
    icon: site.favicon ? (
      <img
        src={site.favicon}
        alt=""
        width={20}
        height={20}
        style={{ borderRadius: 4, objectFit: "cover" }}
        onError={(e) => { e.currentTarget.style.display = "none" }}
      />
    ) : undefined,
  }
}

export function SiteHeader() {
  const { toggle } = useTheme()
  const router = useRouter()
  const contrastRef = useRef<ContrastIconHandle>(null)
  const searchSlotRef = useRef<HTMLDivElement>(null)
  const [searchItems, setSearchItems] = useState<ExpandingSearchItem[]>([])
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { data: session, isPending } = authClient.useSession()

  useEffect(() => {
    let cancelled = false
    fetch("/sites.json")
      .then((res) => (res.ok ? res.json() : []))
      .then((sites: Site[]) => {
        if (!cancelled && Array.isArray(sites)) {
          setSearchItems(sites.map(toItem))
        }
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        searchSlotRef.current?.querySelector("button")?.click()
      }
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [])

  // Close mobile menu on navigation
  useEffect(() => {
    setMobileMenuOpen(false)
  }, [router])

  const isLoggedIn = !!session?.user

  return <>
    <header className="site-header">
      <Link className="site-header__brand" href="/" aria-label="Land home"><span className="site-header__mark" aria-hidden="true"><svg viewBox="0 0 20 32" xmlns="http://www.w3.org/2000/svg"><path d="M0 10.5h14.5l-12.8 12.8 2.1 2.1 12.8-12.8v14.5h.1l2.8-2.8V10.8L16.5 7.6H2.8L0 10.5z" fill="currentColor" /></svg></span><span className="sr-only">Land</span></Link>
      <nav className="site-header__nav" aria-label="Primary navigation">{navigation.map((item) => <a href={navHref(item)} key={item} onClick={(e) => handleNavClick(e, navHref(item))}>{item}</a>)}</nav>
      <div className="site-header__actions">
        <div className="site-header__tools">
          <span className="site-header__es-cell" aria-hidden="true" />
          <div ref={searchSlotRef} id="search" className="site-header__es">
            <ExpandingSearch
              label="Search ideas and design sources"
              placeholder="Search ideas..."
              items={searchItems}
              suggestions={searchItems.slice(0, 5)}
              suggestionsLabel="Popular"
              maxResults={8}
              onSelect={(item) => window.open(item.id, "_blank", "noopener,noreferrer")}
            />
          </div>
          <button 
            className="site-header__theme" 
            type="button" 
            onClick={() => { playSound(chipLay2Sound.dataUri, { volume: 0.5 }); toggle() }}
            aria-label="Toggle theme"
            onMouseEnter={() => contrastRef.current?.startAnimation()}
            onMouseLeave={() => contrastRef.current?.stopAnimation()}
          >
            <ContrastIcon ref={contrastRef} size={16} />
          </button>
        </div>
        {isPending ? (
          <span className="site-header__auth-skeleton" />
        ) : isLoggedIn ? (
          <>
            <FrameButton
              as="link"
              href="/dashboard/chat"
              variant="default"
              glow={false}
              size={10}
              offset={4}
              hoverOffset={4}
              className="px-5 py-2 text-[10px] tracking-[0.18em]"
            >
              Open App
            </FrameButton>
            <UserMenu />
          </>
        ) : (
          <>
            <HighlightButton
              variant="outline"
              onClick={() => router.push("/login")}
              className="h-8 px-4 text-xs"
            >
              Login
            </HighlightButton>
            <HighlightButton
              variant="default"
              onClick={() => router.push("/signup")}
              className="h-8 px-4 text-xs"
            >
              Sign up
            </HighlightButton>
          </>
        )}
      </div>
      <div className="site-header__mobile-controls">
        {isLoggedIn && (
          <Link className="site-header__open-app-mobile" href="/dashboard/chat">Open App</Link>
        )}
        <button
          className="site-header__mobile-theme"
          type="button"
          onClick={() => { playSound(chipLay2Sound.dataUri, { volume: 0.5 }); toggle() }}
          aria-label="Toggle theme"
        >
          <ContrastIcon size={16} />
        </button>
        <button
          className="site-header__mobile-toggle"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {mobileMenuOpen && (
        <div className="site-header__mobile-menu">
          <nav aria-label="Mobile navigation">{navigation.map((item) => <a href={navHref(item)} key={item} onClick={(e) => handleNavClick(e, navHref(item))}>{item}</a>)}</nav>
          {isLoggedIn ? (
            <>
              <Link href="/dashboard/chat">Open App</Link>
              <button className="site-header__mobile-logout" onClick={async () => { await authClient.signOut(); router.push("/") }}>Log out</button>
            </>
          ) : (
            <>
              <HighlightButton
                variant="outline"
                onClick={() => router.push("/login")}
                className="h-8 px-3 text-xs"
              >
                Login
              </HighlightButton>
              <HighlightButton
                variant="default"
                onClick={() => router.push("/signup")}
                className="h-8 px-3 text-xs"
              >
                Sign up
              </HighlightButton>
            </>
          )}
        </div>
      )}
    </header>
  </>
}
