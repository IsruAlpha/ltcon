"use client"

import { Figma, Webflow, Notion, Sketch, Vercel, Svelte } from "@aliimam/logos"
import { AwwwardsIcon, DribbbleIcon, TypewolfIcon, GodlyIcon } from "@/components/brand-icons"
import { LabelSlideButton } from "./label-slide-button"
import { authClient } from "@/lib/auth-client"

const tools = [
  { name: "Awwwards", designation: "Website Awards", description: "Recognizing the best developers & designers.", artwork: "/r/hero-01-light.svg", icon: AwwwardsIcon },
  { name: "Dribbble", designation: "Design Showcase", description: "Discover the top design work from the community.", artwork: "/r/hero-05-light.svg", icon: DribbbleIcon },
  { name: "Typewolf", designation: "Font Inspiration", description: "See real fonts used in the wild on real websites.", artwork: "/r/hero-03-light.svg", icon: TypewolfIcon },
  { name: "Godly", designation: "Design Gallery", description: "The best design inspiration on the internet.", artwork: "/r/hero-04-light.svg", icon: GodlyIcon },
]

const logoIcons = [
  { Icon: Figma, name: "Figma" },
  { Icon: Webflow, name: "Webflow" },
  { Icon: Notion, name: "Notion" },
  { Icon: Sketch, name: "Sketch" },
  { Icon: Vercel, name: "Vercel" },
  { Icon: Svelte, name: "Svelte" },
]

export function HeroSection02() {
  const { data: session } = authClient.useSession()
  const exploreHref = session?.user ? "/dashboard/chat" : "/signup"

  return (
    <>
      {/* ── Desktop hero (reference-matched composition) ── */}
      <section className="design-hero" aria-labelledby="design-code-title">
        <div className="design-hero__panel">
          <div className="design-hero__top-row">
            <h1 id="design-code-title" className="design-hero__headline">Find Ideas</h1>
            <p className="design-hero__intro">Discover hand-picked project ideas from the best corners of the internet. Stop searching, start building.</p>
          </div>
          <div className="design-hero__tools-row">
            <div className="design-hero__logo-stack" aria-label="Creative tool logos">
              {logoIcons.map(({ Icon, name }, index) => <span className="design-hero__logo-disc" data-name={name} key={index}><Icon size={34} aria-hidden="true" /></span>)}
            </div>
            <p className="design-hero__headline design-hero__tools-title">Curated Sources</p>
          </div>
          <div className="design-hero__action-row">
            <p className="design-hero__headline design-hero__learn-title">Learn &amp; Create</p>
            <LabelSlideButton label="EXPLORE DESIGNS" href={exploreHref} />
          </div>
        </div>
        <div className="design-hero__catalogue" id="creative-tools">
          <p className="design-hero__catalogue-label">Some of the top design tools used by professionals</p>
          {/* Desktop: horizontal marquee */}
          <div className="design-hero__marquee" aria-label="Creative tool catalogue">
            <div className="design-hero__track">
              {[...tools, ...tools].map((tool, index) => {
                const Icon = tool.icon
                return <article className="design-hero__card" key={`${tool.name}-${index}`}>
                  <span className="design-hero__card-icon"><Icon aria-hidden="true" /></span>
                  <div className="design-hero__card-copy"><h2>{tool.name}</h2><p>{tool.designation}</p><p>{tool.description}</p></div>
                  <img src={tool.artwork} alt="" />
                </article>
              })}
            </div>
          </div>
          {/* Mobile: horizontal swipeable carousel */}
          <div className="design-hero__mobile-carousel" aria-label="Creative tool catalogue">
            <div className="design-hero__mobile-track">
              {[...tools, ...tools].map((tool, index) => {
                const Icon = tool.icon
                return <article className="design-hero__mobile-card" key={`${tool.name}-${index}`}>
                  <span className="design-hero__mobile-card-icon"><Icon aria-hidden="true" /></span>
                  <div className="design-hero__mobile-card-copy"><h2>{tool.name}</h2><p>{tool.designation}</p><p>{tool.description}</p></div>
                  <img src={tool.artwork} alt="" />
                </article>
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ── Mobile hero (clean, Twitter/X inspired) ── */}
      <section className="hero-mobile" aria-labelledby="hero-headline">
        <div className="hero-mobile__inner">
          <h1 id="hero-headline" className="hero-mobile__headline">
            {session?.user ? "Welcome back" : "Find your next idea"}
          </h1>
          <p className="hero-mobile__subhead">
            Hand-picked project ideas from the best corners of the internet — so you can stop searching and start building.
          </p>

          <div className="hero-mobile__tools">
            <div className="hero-mobile__logo-grid">
              {logoIcons.map(({ Icon, name }, index) => (
                <span key={index} className="hero-mobile__logo-card">
                  <Icon size={22} aria-hidden="true" />
                  <span className="hero-mobile__logo-name">{name}</span>
                </span>
              ))}
            </div>
            <p className="hero-mobile__tools-title">Curated Sources</p>
          </div>

          <div className="hero-mobile__action">
            <LabelSlideButton
              label="EXPLORE IDEAS"
              href={exploreHref}
              className="hero-mobile__btn"
            />
          </div>
        </div>
      </section>
    </>
  )
}
