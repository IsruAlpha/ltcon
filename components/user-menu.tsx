"use client"

import { useState, useRef, useEffect } from "react"
import { authClient } from "@/lib/auth-client"

export function UserMenu() {
  const [open, setOpen] = useState(false)
  const [imgError, setImgError] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const { data: session } = authClient.useSession()

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleEscape)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleEscape)
    }
  }, [])

  if (!session?.user) return null

  const user = session.user
  const initials = (user.name || user.email || "?")
    .split(" ")
    .filter(Boolean)
    .map((w: string) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)

  const showImage = !!user.image && !imgError

  async function handleLogout() {
    await authClient.signOut()
    window.location.href = "/"
  }

  const Avatar = ({ size = "trigger" }: { size?: "trigger" | "header" }) => (
    showImage ? (
      <img
        src={user.image!}
        alt={user.name || user.email || ""}
        className={size === "header" ? "user-menu__avatar user-menu__avatar--header" : "user-menu__avatar"}
        onError={() => setImgError(true)}
        referrerPolicy="no-referrer"
      />
    ) : (
      <span className={`user-menu__avatar user-menu__avatar--initials${size === "header" ? " user-menu__avatar--header" : ""}`}>
        {initials}
      </span>
    )
  )

  return (
    <div className="user-menu" ref={menuRef}>
      <button
        className="user-menu__trigger"
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <Avatar size="trigger" />
      </button>
      {open && (
        <div className="user-menu__dropdown" role="menu">
          <div className="user-menu__header">
            <Avatar size="header" />
            <div className="user-menu__header-text">
              <span className="user-menu__name">{user.name || "User"}</span>
              <span className="user-menu__email">{user.email}</span>
            </div>
          </div>
          <div className="user-menu__separator" />
          <a className="user-menu__item" role="menuitem" href="/dashboard/chat">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            Open Chat
          </a>
          <div className="user-menu__separator" />
          <button className="user-menu__item" role="menuitem" onClick={handleLogout}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Log out
          </button>
        </div>
      )}
    </div>
  )
}
