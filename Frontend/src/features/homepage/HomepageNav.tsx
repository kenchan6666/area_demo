import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../app/authStore'
import { NAV_LINKS } from './homeContent'

export function HomepageNav() {
  const { isAuthenticated } = useAuthStore()
  const navigate = useNavigate()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Animate mobile menu items when open
  useEffect(() => {
    if (!menuRef.current) return
    const items = menuRef.current.querySelectorAll<HTMLElement>('.hp-nav__mobile-link')
    if (menuOpen) {
      items.forEach((el, i) => {
        el.style.transitionDelay = `${i * 50}ms`
        requestAnimationFrame(() => el.classList.add('visible'))
      })
    } else {
      items.forEach((el) => {
        el.classList.remove('visible')
        el.style.transitionDelay = '0ms'
      })
    }
  }, [menuOpen])

  function scrollTo(anchor: string) {
    setMenuOpen(false)
    const el = document.querySelector(anchor)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function handleCta() {
    navigate(isAuthenticated ? '/dashboard' : '/register')
  }

  return (
    <>
      <nav className={`hp-nav${scrolled ? ' hp-nav--scrolled' : ''}`} role="navigation" aria-label="主导航">
        <div className="hp-nav__inner">
          <Link to="/" className="hp-nav__logo" aria-label="工程寶首页">
            <div className="hp-nav__logo-mark">工</div>
            <span className="hp-nav__logo-name">工程寶</span>
          </Link>

          <ul className="hp-nav__links">
            {NAV_LINKS.map((link) => (
              <li key={link.anchor}>
                <a
                  className="hp-nav__link"
                  href={link.anchor}
                  onClick={(e) => { e.preventDefault(); scrollTo(link.anchor) }}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="hp-nav__actions">
            <Link to="/login" className="hp-btn hp-btn--ghost">登录</Link>
            <button className="hp-btn hp-btn--primary" onClick={handleCta}>
              {isAuthenticated ? '进入应用' : '免费注册'}
            </button>
          </div>

          <button
            className="hp-nav__burger"
            aria-label={menuOpen ? '关闭菜单' : '打开菜单'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            )}
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      <div ref={menuRef} className={`hp-nav__mobile-menu${menuOpen ? ' open' : ''}`}>
        {NAV_LINKS.map((link) => (
          <a
            key={link.anchor}
            className="hp-nav__mobile-link"
            href={link.anchor}
            onClick={(e) => { e.preventDefault(); scrollTo(link.anchor) }}
          >
            {link.label}
          </a>
        ))}
        <Link to="/login" className="hp-nav__mobile-link" onClick={() => setMenuOpen(false)}>登录</Link>
        <a className="hp-nav__mobile-link" href="#" onClick={(e) => { e.preventDefault(); setMenuOpen(false); handleCta() }}>
          {isAuthenticated ? '进入应用 →' : '免费注册 →'}
        </a>
      </div>
    </>
  )
}
