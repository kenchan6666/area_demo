import { useEffect, useRef } from 'react'
import { COMPARISON_ROWS } from './homeContent'

export function ComparisonSection() {
  const tableRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const table = tableRef.current
    if (!table) return

    const rows = Array.from(table.querySelectorAll<HTMLElement>('.hp-comparison__row'))

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          rows.forEach((row, i) => {
            setTimeout(() => row.classList.add('hp-comparison__row--visible'), i * 80)
          })
          observer.disconnect()
        })
      },
      { threshold: 0.1 },
    )

    observer.observe(table)
    return () => observer.disconnect()
  }, [])

  return (
    <section id="comparison" className="hp-section">
      <div className="hp-container">
        <div className="hp-section__header">
          <span className="hp-section__eyebrow">效果对比</span>
          <h2 className="hp-section__title">传统方式 vs. 工程寶</h2>
          <p className="hp-section__subtitle">
            一张表格，看清两种工作方式的本质差距
          </p>
        </div>

        <div className="hp-comparison__table" ref={tableRef} role="table" aria-label="传统方式与工程寶对比">
          <div className="hp-comparison__header" role="row">
            <span role="columnheader">对比维度</span>
            <span role="columnheader">传统方式</span>
            <span className="hp-comparison__header-tool" role="columnheader">工程寶</span>
          </div>
          {COMPARISON_ROWS.map((row) => (
            <div key={row.id} className="hp-comparison__row" role="row">
              <span className="hp-comparison__dim" role="cell">{row.dimension}</span>
              <span className="hp-comparison__bad" role="cell">{row.traditional}</span>
              <span className="hp-comparison__good" role="cell">{row.tool}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
