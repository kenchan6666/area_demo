import { useEffect, useRef } from 'react'
import { FEATURE_CARDS } from './homeContent'

export function FeaturesSection() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const cards = Array.from(container.querySelectorAll<HTMLElement>('.hp-feature-card'))

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          cards.forEach((card, i) => {
            setTimeout(() => card.classList.add('hp-reveal--visible'), i * 100)
          })
          observer.disconnect()
        })
      },
      { threshold: 0.1 },
    )

    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  return (
    <section id="features" className="hp-section">
      <div className="hp-container">
        <div className="hp-section__header">
          <span className="hp-section__eyebrow">产品功能</span>
          <h2 className="hp-section__title">专为装修报价打造的智能工具</h2>
          <p className="hp-section__subtitle">
            从面积识别到报价生成，工程寶覆盖装修报价全流程
          </p>
        </div>

        <div className="hp-features__grid" ref={containerRef}>
          {FEATURE_CARDS.map((card) => (
            <div key={card.id} className="hp-feature-card hp-reveal">
              <span className="hp-feature-card__icon" role="img" aria-label={card.title}>
                {card.icon}
              </span>
              <h3 className="hp-feature-card__title">{card.title}</h3>
              <p className="hp-feature-card__desc">{card.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
