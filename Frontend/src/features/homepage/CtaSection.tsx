import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../app/authStore'
import { useSingleReveal } from './useScrollReveal'

export function CtaSection() {
  const { isAuthenticated } = useAuthStore()
  const navigate = useNavigate()
  const ref = useSingleReveal(0.2)

  function handlePrimary() {
    navigate(isAuthenticated ? '/dashboard' : '/register')
  }

  return (
    <section
      className="hp-cta hp-reveal"
      ref={ref as React.RefObject<HTMLElement>}
    >
      <div className="hp-container" style={{ position: 'relative' }}>
        <span className="hp-cta__eyebrow">立即开始</span>
        <h2 className="hp-cta__title">
          告别混乱，让装修报价变得简单
        </h2>
        <p className="hp-cta__subtitle">
          免费注册，无需信用卡。数分钟内生成您的第一份专业装修报价。
        </p>
        <div className="hp-cta__actions">
          <button
            className="hp-btn hp-btn--cta-primary"
            onClick={handlePrimary}
          >
            {isAuthenticated ? '进入应用' : '免费开始使用'}
          </button>
          <button
            className="hp-btn hp-btn--cta-ghost"
            onClick={() => {
              const el = document.getElementById('features')
              el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }}
          >
            了解功能详情
          </button>
        </div>
      </div>
    </section>
  )
}
