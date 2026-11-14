export function FeatureSection() {
  return (
    <>
      {/* ── Desktop ── */}
      <section className="feature-03" id="philosophy" aria-labelledby="feature-title-desktop">
        <div className="feature-03__frame">
          <span className="feature-03__corner feature-03__corner--tl" />
          <span className="feature-03__corner feature-03__corner--tr" />
          <span className="feature-03__corner feature-03__corner--bl" />
          <span className="feature-03__corner feature-03__corner--br" />
          <p className="feature-03__eyebrow">Land makes work clear</p>
          <h2 id="feature-title-desktop">"<strong>Good ideas</strong> should be easy to understand because <strong>simple tools make progress easier</strong>."</h2>
        </div>
      </section>

      {/* ── Mobile ── */}
      <section className="feature-mobile" id="philosophy" aria-labelledby="feature-title">
        <div className="feature-mobile__frame">
          <p className="feature-mobile__eyebrow">Land makes work clear</p>
          <h2 id="feature-title">
            "<strong>Good ideas</strong> should be easy to understand because <strong>simple tools make progress easier</strong>."
          </h2>
        </div>
      </section>
    </>
  )
}
