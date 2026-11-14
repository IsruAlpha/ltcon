import { Github } from "@aliimam/logos"

const columns = [
  { title: "Product", links: ["Features", "Integrations", "Pricing"] },
  { title: "Company", links: ["About", "Contact", "Updates"] },
  { title: "Resources", links: ["Guides", "Help center", "Privacy"] },
]

export function SiteFooter() {
  return <footer className="site-footer" id="contact">
    <div className="site-footer__top"><div><a className="site-footer__brand" href="#top"><span aria-hidden="true"><svg viewBox="0 0 20 32" xmlns="http://www.w3.org/2000/svg"><path d="M0 10.5h14.5l-12.8 12.8 2.1 2.1 12.8-12.8v14.5h.1l2.8-2.8V10.8L16.5 7.6H2.8L0 10.5z" fill="currentColor" /></svg></span>Land</a><p>Clear tools for better creative work.</p></div><div className="site-footer__links">{columns.map((column) => <div key={column.title}><h2>{column.title}</h2>{column.links.map((link) => <a href={`#${link.toLowerCase().replace(" ", "-")}`} key={link}>{link}</a>)}</div>)}</div></div>
    <div className="site-footer__bottom"><p>© 2026 Land. Made for making.</p><div><a href="#top" aria-label="Land on GitHub"><Github size={14} /></a></div></div>
  </footer>
}
