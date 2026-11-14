"use client"

import { useState } from "react"
import Link from "next/link"
import { authClient } from "@/lib/auth-client"

export function SignupForm({ next }: { next: string }) {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")
    try {
      const { error: authError } = await authClient.signUp.email({
        name,
        email,
        password,
      })
      if (authError) {
        setError(authError.message || "Failed to create account")
      } else {
        window.location.href = next
      }
    } catch {
      setError("Something went wrong")
    }
    setLoading(false)
  }

  async function handleGithub() {
    setError("")
    try {
      const result = await authClient.signIn.social({
        provider: "github",
        callbackURL: next,
      })
      if (result?.error) {
        setError(result.error.message || "GitHub sign-in failed")
      }
    } catch {
      setError("GitHub sign-in failed")
    }
  }

  async function handleGoogle() {
    setError("")
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: next,
      })
      if (result?.error) {
        setError(result.error.message || "Google sign-in failed")
      }
    } catch {
      setError("Google sign-in failed")
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-page__image">
        <img
          src="https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&q=80"
          alt=""
          className="auth-page__bg"
        />
        <div className="auth-page__image-overlay">
          <Link href="/" className="auth-page__logo" aria-label="Land home">
            <svg viewBox="0 0 20 32" xmlns="http://www.w3.org/2000/svg">
              <path d="M0 10.5h14.5l-12.8 12.8 2.1 2.1 12.8-12.8v14.5h.1l2.8-2.8V10.8L16.5 7.6H2.8L0 10.5z" fill="#fff" />
            </svg>
            <span>Land</span>
          </Link>
          <p className="auth-page__tagline">Find your next<br/>big idea.</p>
        </div>
      </div>
      <div className="auth-page__form-side">
        <div className="auth-page__form-wrapper">
          <Link href="/" className="auth-page__mobile-logo" aria-label="Land home">
            <svg viewBox="0 0 20 32" xmlns="http://www.w3.org/2000/svg">
              <path d="M0 10.5h14.5l-12.8 12.8 2.1 2.1 12.8-12.8v14.5h.1l2.8-2.8V10.8L16.5 7.6H2.8L0 10.5z" fill="currentColor" />
            </svg>
            <span>Land</span>
          </Link>
          <h1 className="auth-page__title">Create your account</h1>
          <p className="auth-page__subtitle">Start discovering hand-picked project ideas.</p>
          {error && <p style={{ color: "#ef4444", fontSize: 13, marginBottom: 16 }}>{error}</p>}
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="auth-form__field">
              <label htmlFor="name">Name</label>
              <input
                id="name"
                type="text"
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="auth-form__field">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="auth-form__field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="auth-form__submit" disabled={loading}>
              {loading ? "Creating account..." : "Create account"}
            </button>
          </form>
          <div className="auth-form__divider"><span>or continue with</span></div>
          <div className="auth-form__socials">
            <button type="button" className="auth-form__social-btn" onClick={handleGoogle}>
              <svg viewBox="0 0 24 24" width="18" height="18"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.53 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
              Google
            </button>
            <button type="button" className="auth-form__social-btn" onClick={handleGithub}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 0C6.626 0 2 4.373 2 9.5c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.333-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301-1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
              GitHub
            </button>
          </div>
          <p className="auth-page__switch">
            Already have an account?{" "}
            <Link href={`/login${next === "/dashboard/chat" ? "" : `?next=${encodeURIComponent(next)}`}`}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
