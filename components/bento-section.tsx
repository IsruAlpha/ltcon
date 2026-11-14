/* ── Dotted grid with brand logos ── */
function IntegrationGrid() {
  const brands = [
    { name: "Awwwards", x: 28, y: 30, color: "#888" },
    { name: "Dribbble", x: 140, y: 48, color: "#ea4c89" },
    { name: "Typewolf", x: 82, y: 90, color: "#f5a623" },
    { name: "Godly", x: 200, y: 72, color: "#6366f1" },
    { name: "Screenlane", x: 160, y: 130, color: "#34d399" },
  ]

  const dots: [number, number][] = []
  for (let c = 0; c < 24; c++) {
    for (let r = 0; r < 16; r++) {
      dots.push([c * 12, r * 12])
    }
  }

  return (
    <div className="b7-grid-mock" aria-hidden="true">
      <svg viewBox="0 0 288 200" width="100%" height="100%">
        {dots.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x + 4} cy={y + 4} r={1} fill="#2a2a2a" />
        ))}
        {brands.map((b) => (
          <g key={b.name}>
            <rect x={b.x - 20} y={b.y - 10} width={80} height={22} rx={6} fill="#181818" stroke="#2a2a2a" strokeWidth={1} />
            <circle cx={b.x - 10} cy={b.y + 1} r={5} fill={b.color} opacity={0.2} />
            <circle cx={b.x - 10} cy={b.y + 1} r={3} fill={b.color} />
            <text x={b.x + 2} y={b.y + 5} fontSize={8} fill="#888" fontFamily="sans-serif">{b.name}</text>
          </g>
        ))}
      </svg>
    </div>
  )
}

/* ── Chat interface mock ── */
function ChatMock() {
  return (
    <div className="b7-chat-mock" aria-hidden="true">
      <div className="b7-chat-mock__header">
        <div className="b7-chat-mock__dot" />
        <div className="b7-chat-mock__dot" />
        <div className="b7-chat-mock__dot" />
      </div>
      <div className="b7-chat-mock__body">
        <div className="b7-chat-mock__msg b7-chat-mock__msg--user">
          Find SaaS landing page inspiration
        </div>
        <div className="b7-chat-mock__msg b7-chat-mock__msg--ai">
          <div className="b7-chat-mock__line" style={{ width: "85%" }} />
          <div className="b7-chat-mock__line" style={{ width: "70%" }} />
          <div className="b7-chat-mock__line" style={{ width: "55%" }} />
        </div>
      </div>
      <div className="b7-chat-mock__input">
        <div className="b7-chat-mock__toggles">
          <span className="b7-chat-mock__pill">Web</span>
          <span className="b7-chat-mock__pill b7-chat-mock__pill--active">All sources</span>
          <span className="b7-chat-mock__pill">Awwwards</span>
        </div>
        <div className="b7-chat-mock__field">
          <span className="b7-chat-mock__placeholder">Ask Land anything...</span>
          <div className="b7-chat-mock__mic">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/><path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/></svg>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── Feature check icons ── */
function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6L9 17l-5-5" />
    </svg>
  )
}

const features = [
  "40+ design sources indexed daily",
  "AI-powered relevance scoring",
  "Save and organize collections",
  "Export ideas as moodboards",
  "Real-time trend detection",
  "Share with your team",
]

const sourceList = [
  { name: "Awwwards", count: "12.4k" },
  { name: "Dribbble", count: "8.7k" },
  { name: "Typewolf", count: "3.2k" },
  { name: "Godly", count: "5.1k" },
  { name: "Screenlane", count: "6.8k" },
  { name: "Collect UI", count: "4.3k" },
]

export function BentoSection() {
  return (
    <>
      {/* ── Desktop ── */}
      <section className="b7" id="solution" aria-labelledby="b7-title-desktop">
        <div className="b7__header">
          <p className="b7__eyebrow">Why Land</p>
          <h2 id="b7-title-desktop" className="b7__title">
            Everything you need to find your next idea
          </h2>
          <p className="b7__sub">
            One AI. Dozens of sources. Infinite starting points.
          </p>
        </div>

        <div className="b7__grid">
          <article className="b7__card">
            <div className="b7__card-visual">
              <ChatMock />
            </div>
            <div className="b7__card-content">
              <h3 className="b7__card-title">Search with AI</h3>
              <p className="b7__card-desc">
                Describe what you&apos;re looking for. Land searches every source and brings back exactly what matches your vision.
              </p>
            </div>
          </article>

          <article className="b7__card">
            <div className="b7__card-visual b7__card-visual--grid">
              <IntegrationGrid />
            </div>
            <div className="b7__card-content">
              <h3 className="b7__card-title">Curated sources</h3>
              <p className="b7__card-desc">
                Every major design gallery, award site, and inspiration hub — all in one place. Updated daily.
              </p>
            </div>
          </article>
        </div>

        <article className="b7__bottom">
          <div className="b7__bottom-inner">
            <div className="b7__sources">
              <h4 className="b7__sources-title">Integrated Sources</h4>
              <div className="b7__sources-list">
                {sourceList.map((s) => (
                  <div className="b7__source-row" key={s.name}>
                    <span className="b7__source-name">{s.name}</span>
                    <span className="b7__source-count">{s.count} ideas</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="b7__features">
              <h4 className="b7__features-title">Built for makers</h4>
              <ul className="b7__checklist">
                {features.map((f) => (
                  <li className="b7__check-item" key={f}>
                    <span className="b7__check-icon"><CheckIcon /></span>
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </article>
      </section>

      {/* ── Mobile ── */}
      <section className="bento-mobile" id="solution" aria-labelledby="b7-title">
        <div className="bento-mobile__header">
          <p className="bento-mobile__eyebrow">Why Land</p>
          <h2 id="b7-title" className="bento-mobile__title">
            Everything you need to find your next idea
          </h2>
          <p className="bento-mobile__sub">
            One AI. Dozens of sources. Infinite starting points.
          </p>
        </div>

        <div className="bento-mobile__grid">
          <article className="bento-mobile__card">
            <div className="bento-mobile__card-visual">
              <ChatMock />
            </div>
            <div className="bento-mobile__card-content">
              <h3 className="bento-mobile__card-title">Search with AI</h3>
              <p className="bento-mobile__card-desc">
                Describe what you&apos;re looking for. Land searches every source and brings back exactly what matches your vision.
              </p>
            </div>
          </article>

          <article className="bento-mobile__card">
            <div className="bento-mobile__card-visual bento-mobile__card-visual--grid">
              <IntegrationGrid />
            </div>
            <div className="bento-mobile__card-content">
              <h3 className="bento-mobile__card-title">Curated sources</h3>
              <p className="bento-mobile__card-desc">
                Every major design gallery, award site, and inspiration hub — all in one place. Updated daily.
              </p>
            </div>
          </article>
        </div>

        <div className="bento-mobile__bottom">
          <div className="bento-mobile__bottom-inner">
            <div className="bento-mobile__sources">
              <h4 className="bento-mobile__sources-title">Integrated Sources</h4>
              <div className="bento-mobile__sources-list">
                {sourceList.map((s) => (
                  <div className="bento-mobile__source-row" key={s.name}>
                    <span className="bento-mobile__source-name">{s.name}</span>
                    <span className="bento-mobile__source-count">{s.count} ideas</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bento-mobile__features">
              <h4 className="bento-mobile__features-title">Built for makers</h4>
              <ul className="bento-mobile__checklist">
                {features.map((f) => (
                  <li className="bento-mobile__check-item" key={f}>
                    <span className="bento-mobile__check-icon"><CheckIcon /></span>
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
