import { Link } from 'react-router-dom'

export function HomepageFooter() {
  const year = new Date().getFullYear()

  return (
    <footer className="hp-footer">
      <div className="hp-container">
        <div className="hp-footer__inner">
          <Link to="/" className="hp-footer__brand" aria-label="返回首页">
            <div className="hp-nav__logo-mark" style={{ width: 28, height: 28, fontSize: 13, borderRadius: 7 }}>工</div>
            <span className="hp-footer__brand-name">工程寶</span>
          </Link>

          <p className="hp-footer__copy">© {year} 工程寶. All rights reserved.</p>

          <ul className="hp-footer__links">
            <li><a href="#" className="hp-footer__link">隐私政策</a></li>
            <li><a href="#" className="hp-footer__link">使用条款</a></li>
            <li><a href="#" className="hp-footer__link">联系我们</a></li>
          </ul>
        </div>
      </div>
    </footer>
  )
}
