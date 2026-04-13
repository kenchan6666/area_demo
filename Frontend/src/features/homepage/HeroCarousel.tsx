import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../app/authStore'
import { SLIDES } from './homeContent'

const AUTO_PLAY_MS = 5000
const RESUME_AFTER_MS = 5000

export function HeroCarousel() {
  const { isAuthenticated } = useAuthStore()
  const navigate = useNavigate()
  const [current, setCurrent] = useState(0)
  const [exiting, setExiting] = useState<number | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hovered = useRef(false)
  const resumeRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const goTo = useCallback((next: number) => {
    setExiting(current)
    setCurrent(next)
    setTimeout(() => setExiting(null), 500)
  }, [current])

  const startAutoPlay = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = setInterval(() => {
      if (!hovered.current) {
        setCurrent((c) => {
          const next = (c + 1) % SLIDES.length
          setExiting(c)
          setTimeout(() => setExiting(null), 500)
          return next
        })
      }
    }, AUTO_PLAY_MS)
  }, [])

  useEffect(() => {
    startAutoPlay()
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [startAutoPlay])

  function handleManual(next: number) {
    if (next === current) return
    goTo(next)
    if (timerRef.current) clearInterval(timerRef.current)
    if (resumeRef.current) clearTimeout(resumeRef.current)
    resumeRef.current = setTimeout(startAutoPlay, RESUME_AFTER_MS)
  }

  function handleCta(href: string) {
    if (isAuthenticated && href === '/register') {
      navigate('/dashboard')
    } else {
      navigate(href)
    }
  }

  return (
    <section className="hp-hero" aria-label="产品亮点轮播">
      <div
        className="hp-carousel"
        onMouseEnter={() => { hovered.current = true }}
        onMouseLeave={() => { hovered.current = false }}
      >
        {SLIDES.map((slide, idx) => (
          <div
            key={slide.id}
            className={[
              'hp-carousel__slide',
              idx === current ? 'hp-carousel__slide--active' : '',
              idx === exiting ? 'hp-carousel__slide--exit-left' : '',
            ].filter(Boolean).join(' ')}
            style={{ background: slide.background }}
            aria-hidden={idx !== current}
          >
            <div className="hp-container" style={{ width: '100%' }}>
              <div className="hp-carousel__content">
                {slide.badge && (
                  <span className="hp-carousel__badge">{slide.badge}</span>
                )}
                <h1 className="hp-carousel__headline">{slide.headline}</h1>
                <p className="hp-carousel__subline">{slide.subline}</p>
                <div className="hp-carousel__cta">
                  <button
                    className="hp-btn hp-btn--accent"
                    style={{ fontSize: '16px', padding: '13px 32px' }}
                    onClick={() => handleCta(slide.cta.href)}
                  >
                    {slide.cta.label}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}

        {/* Arrows (only if >1 slide) */}
        {SLIDES.length > 1 && (
          <>
            <button
              className="hp-carousel__arrow hp-carousel__arrow--prev"
              aria-label="上一张"
              onClick={() => handleManual((current - 1 + SLIDES.length) % SLIDES.length)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <button
              className="hp-carousel__arrow hp-carousel__arrow--next"
              aria-label="下一张"
              onClick={() => handleManual((current + 1) % SLIDES.length)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </>
        )}

        {/* Dots */}
        <div className="hp-carousel__dots" role="tablist" aria-label="幻灯片指示器">
          {SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              role="tab"
              aria-selected={idx === current}
              aria-label={`切换到第 ${idx + 1} 张`}
              className={`hp-carousel__dot${idx === current ? ' hp-carousel__dot--active' : ''}`}
              onClick={() => handleManual(idx)}
            />
          ))}
        </div>
      </div>

      {/* Scroll cue
      <div className="hp-hero__scroll" aria-hidden="true">
        <svg width="18" height="28" viewBox="0 0 18 28" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="1" y="1" width="16" height="26" rx="8" />
          <circle cx="9" cy="8" r="2" fill="currentColor" />
        </svg>
      </div> */}
    </section>
  )
}
