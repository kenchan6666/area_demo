import { useEffect, useRef, useState } from 'react'
import { BENEFIT_STATS } from './homeContent'

function useCountUp(target: number, duration = 1200, active: boolean) {
  const [count, setCount] = useState(0)
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    if (!active) return
    const start = performance.now()

    function tick(now: number) {
      const elapsed = now - start
      const progress = Math.min(elapsed / duration, 1)
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3)
      setCount(Math.round(target * eased))
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick)
      }
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }
  }, [target, duration, active])

  return count
}

function StatItem({ stat, active }: { stat: typeof BENEFIT_STATS[0]; active: boolean }) {
  const count = useCountUp(stat.value, 1200, active)

  return (
    <div className="hp-benefit-item">
      <div className="hp-benefit-item__value" aria-label={`${stat.value}${stat.unit}${stat.suffix ?? ''}`}>
        <span>{count}</span>
        <span className="hp-benefit-item__unit">{stat.unit}</span>
        {stat.suffix && <span className="hp-benefit-item__suffix">{stat.suffix}</span>}
      </div>
      <p className="hp-benefit-item__label">{stat.label}</p>
    </div>
  )
}

export function BenefitsSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const [active, setActive] = useState(false)

  useEffect(() => {
    const el = sectionRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setActive(true)
          observer.disconnect()
        }
      },
      { threshold: 0.25 },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <section id="benefits" className="hp-section hp-section--alt" ref={sectionRef}>
      <div className="hp-container">
        <div className="hp-section__header">
          <span className="hp-section__eyebrow">数据优势</span>
          <h2 className="hp-section__title">用数字说话</h2>
          <p className="hp-section__subtitle">
            工程寶已帮助数百位业主和装修团队节省时间、降低成本
          </p>
        </div>

        <div className="hp-benefits__grid">
          {BENEFIT_STATS.map((stat) => (
            <StatItem key={stat.id} stat={stat} active={active} />
          ))}
        </div>
      </div>
    </section>
  )
}
