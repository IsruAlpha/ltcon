"use client"

import { useEffect, useState, useRef } from "react"

type Site = {
  title: string | null
  url: string
  description: string | null
  favicon: string | null
  image: string | null
}

export function SearchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<Site[]>([])
  const [loading, setLoading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      inputRef.current?.focus()
      setQuery("")
      fetchResults("")
    }
  }, [open])

  useEffect(() => {
    const t = setTimeout(() => fetchResults(query), 200)
    return () => clearTimeout(t)
  }, [query])

  async function fetchResults(q: string) {
    setLoading(true)
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`)
      const data = await res.json()
      setResults(data)
    } catch {
      setResults([])
    }
    setLoading(false)
  }

  if (!open) return null

  return (
    <div className="search-overlay" onClick={onClose}>
      <div className="search-modal" onClick={(e) => e.stopPropagation()}>
        <div className="search-modal__header">
          <input
            ref={inputRef}
            className="search-modal__input"
            placeholder="Search design sources..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && onClose()}
          />
          <kbd className="search-modal__kbd">ESC</kbd>
        </div>
        <div className="search-modal__results">
          {loading && <p className="search-modal__loading">Searching...</p>}
          {!loading && results.length === 0 && (
            <p className="search-modal__empty">No results found.</p>
          )}
          {!loading && results.map((site) => (
            <a
              key={site.url}
              href={site.url}
              target="_blank"
              rel="noopener noreferrer"
              className="search-modal__card"
            >
              {site.favicon && (
                <img
                  src={site.favicon}
                  alt=""
                  className="search-modal__favicon"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = "none" }}
                />
              )}
              <div className="search-modal__card-body">
                <h3>{site.title || site.url}</h3>
                {site.description && <p>{site.description}</p>}
              </div>
              <img
                  src={`/api/preview?url=${encodeURIComponent(site.url)}`}
                  alt=""
                  className="search-modal__thumb"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = "none" }}
                />
            </a>
          ))}
        </div>
      </div>
    </div>
  )
}
