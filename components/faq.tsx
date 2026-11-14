"use client"

import { useEffect, useRef, useState } from "react"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"

const faqs = [
  {
    value: "what",
    question: "What is Land?",
    answer: "Land is a curated gallery of hand-picked project ideas and inspiration for developers and designers. We crawl the best design galleries, award sites, and inspiration hubs so you don't have to.",
  },
  {
    value: "free",
    question: "Is it free to use?",
    answer: "Yes, browsing ideas is completely free. Sign up to save your favorite ideas to personal boards and get personalized recommendations based on your interests.",
  },
  {
    value: "sources",
    question: "How do you find ideas?",
    answer: "We use WebClaw to scout around 50 design galleries — including Godly, Collect UI, One Page Love, SiteInspire, CSS Design Awards, and Lapa Ninja — and new sites are discovered every few hours. Community submissions are reviewed by our team before they go live.",
  },
  {
    value: "submit",
    question: "Can I submit my own project?",
    answer: "Absolutely! Once you sign up, you can submit your own project ideas. Our curation team reviews submissions before publishing them to ensure quality.",
  },
  {
    value: "updates",
    question: "How often is content updated?",
    answer: "We add new hand-picked ideas daily. Our automated crawlers constantly scout the internet, and our team curates the best finds for you.",
  },
  {
    value: "different",
    question: "What makes Land different from just Googling?",
    answer: "Instead of sifting through hundreds of search results, Land gives you a focused, curated feed of the best project ideas from trusted sources. It's like having a personal design scout.",
  },
]

export function FaqSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const mobileSectionRef = useRef<HTMLElement>(null)
  const [openItem, setOpenItem] = useState<string>("")
  const hasOpened = useRef(false)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasOpened.current) {
          hasOpened.current = true
          setOpenItem("what")
        }
      },
      { threshold: 0.3 }
    )

    const nodes = [sectionRef.current, mobileSectionRef.current]
    nodes.forEach((node) => node && observer.observe(node))
    return () => observer.disconnect()
  }, [])

  return (
    <>
      {/* ── Desktop ── */}
      <section className="faq-section" id="faq" ref={sectionRef}>
        <div className="faq-section__inner">
          <div className="faq-section__header">
            <p className="faq-section__eyebrow">FAQ</p>
            <h2 className="faq-section__title">Frequently Asked Questions</h2>
            <p className="faq-section__subtitle">Discover quick and comprehensive answers to common questions about our platform, services, and features.</p>
          </div>
          <Accordion className="faq-section__list" value={openItem} onValueChange={setOpenItem}>
            {faqs.map((faq) => (
              <AccordionItem value={faq.value} key={faq.value} className="faq-section__item">
                <AccordionTrigger className="faq-section__trigger">
                  <span className="faq-section__question-box">{faq.question}</span>
                </AccordionTrigger>
                <AccordionContent className="faq-section__answer">
                  <div className="faq-section__answer-box">{faq.answer}</div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* ── Mobile ── */}
      <section className="faq-mobile" id="faq-mobile" ref={mobileSectionRef}>
        <div className="faq-mobile__inner">
          <div className="faq-mobile__header">
            <p className="faq-mobile__eyebrow">FAQ</p>
            <h2 className="faq-mobile__title">Frequently Asked Questions</h2>
            <p className="faq-mobile__subtitle">Discover quick and comprehensive answers to common questions about our platform, services, and features.</p>
          </div>
          <Accordion className="faq-mobile__list" value={openItem} onValueChange={setOpenItem}>
            {faqs.map((faq) => (
              <AccordionItem value={faq.value} key={faq.value} className="faq-mobile__item">
                <AccordionTrigger className="faq-mobile__trigger">
                  <span className="faq-mobile__question-box">{faq.question}</span>
                </AccordionTrigger>
                <AccordionContent className="faq-mobile__answer">
                  <div className="faq-mobile__answer-box">{faq.answer}</div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>
    </>
  )
}
