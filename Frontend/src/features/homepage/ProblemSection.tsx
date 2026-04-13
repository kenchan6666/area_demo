import { useEffect, useRef } from 'react'
import { PAIN_POINTS } from './homeContent'

export function ProblemSection() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const cards = Array.from(container.querySelectorAll<HTMLElement>('.hp-problem-card'))

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          cards.forEach((card, i) => {
            setTimeout(() => card.classList.add('hp-reveal--visible'), i * 90)
          })
          observer.disconnect()
        })
      },
      { threshold: 0.12 },
    )

    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  return (
    <section id="problems" className="hp-section hp-section--alt">
      <div className="hp-container">
        <div className="hp-section__header">
          <span className="hp-section__eyebrow">问题场景</span>
          <h2 className="hp-section__title">装修报价，为什么总是一团糟？</h2>
          <p className="hp-section__subtitle">
            传统装修报价流程充满隐患，每一个环节都可能成为业主的噩梦
          </p>
        </div>

        <div className="hp-problems__grid" ref={containerRef}>
          {PAIN_POINTS.map((point) => (
            <div key={point.id} className="hp-problem-card hp-reveal">
              <span className="hp-problem-card__icon" role="img" aria-label={point.title}>
                {point.icon}
              </span>
              <h3 className="hp-problem-card__title">{point.title}</h3>
              <p className="hp-problem-card__desc">{point.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
