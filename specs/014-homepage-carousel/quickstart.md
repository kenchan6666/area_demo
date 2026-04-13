# Quickstart: 公开主页（首页）实现指南

**Branch**: `014-homepage-carousel` | **Date**: 2026-04-10

---

## 前置条件

- Node.js 18+ 已安装
- 已在 `014-homepage-carousel` 分支上
- 前端依赖已安装：`cd Frontend && npm install`
- 开发服务器：`npm run dev`（Vite，默认 http://localhost:5173）

---

## 实现顺序（推荐）

按以下顺序实现，每步均可独立运行验证：

```
Step 1: 创建 homeContent.ts（静态数据）
Step 2: 创建 homepage.css（CSS 变量与基础样式）
Step 3: 实现 HomepageNav.tsx（导航栏）
Step 4: 实现 HeroCarousel.tsx（轮播图）
Step 5: 实现 ProblemSection.tsx（痛点区块）
Step 6: 实现 FeaturesSection.tsx（功能介绍区块）
Step 7: 实现 BenefitsSection.tsx（好处/计数区块）
Step 8: 实现 ComparisonSection.tsx（对比区块）
Step 9: 实现 CtaSection.tsx + HomepageFooter.tsx
Step 10: 组装 HomePage.tsx（根组件）
Step 11: 修改 routes/index.tsx（注册公开 / 路由）
Step 12: 验证：响应式、动效、路由跳转
```

---

## Step 1: 静态内容数据

**文件**: `Frontend/src/features/homepage/homeContent.ts`

```typescript
// 导出所有首页内容常量
// 参考 data-model.md 中的类型定义
// 占位图片使用 CSS 渐变背景色，无需真实图片 URL

export const SLIDES: Slide[] = [
  {
    id: 'slide-1',
    headline: '装修报价，从此告别混乱',
    subline: '工程寶让您在分钟内生成专业装修报价，清晰透明，不再漏项。',
    backgroundColor: 'linear-gradient(135deg, #1a3a2e 0%, #2d5a46 100%)',
    cta: { label: '立即免费试用', href: '/login' },
  },
  // ... 更多幻灯片
]

export const PAIN_POINTS: PainPoint[] = [ /* ... */ ]
export const FEATURE_CARDS: FeatureCard[] = [ /* ... */ ]
export const BENEFIT_STATS: BenefitStat[] = [ /* ... */ ]
export const COMPARISON_ROWS: ComparisonRow[] = [ /* ... */ ]
```

---

## Step 2: 首页 CSS 变量

**文件**: `Frontend/src/features/homepage/homepage.css`

```css
/* 首页专用变量 — 继承 index.css 的 :root 变量 */
.hp-root {
  /* 品牌强调色（仅首页 CTA 使用） */
  --hp-accent:       #1a6b5a;
  --hp-accent-hover: #155a4a;
  --hp-accent-light: rgba(26, 107, 90, 0.08);

  /* 首页导航栏高度（独立于 Portal --nav-h） */
  --hp-nav-h: 64px;

  /* 内容最大宽度 */
  --hp-max-w: 1280px;

  /* 动效时长 */
  --hp-transition-fast:   150ms;
  --hp-transition-base:   200ms;
  --hp-transition-slide:  500ms;
  --hp-transition-reveal: 500ms;
  --hp-transition-count:  1200ms;
}
```

**命名规范**: 所有首页类名以 `.hp-` 开头，防止与 `.portal-*` 冲突。

---

## Step 3: HomepageNav 关键实现

```tsx
// Frontend/src/features/homepage/components/HomepageNav.tsx

// 关键：监听滚动控制导航栏背景
useEffect(() => {
  const onScroll = () => {
    setIsScrolled(window.scrollY > window.innerHeight * 0.8)
  }
  window.addEventListener('scroll', onScroll, { passive: true })
  return () => window.removeEventListener('scroll', onScroll)
}, [])

// CSS: 导航栏背景过渡
// .hp-nav { transition: background var(--hp-transition-base) ease, backdrop-filter var(--hp-transition-base) ease; }
// .hp-nav--scrolled { background: var(--s-raised); backdrop-filter: blur(12px); border-bottom: 1px solid var(--b-default); }
```

**移动端汉堡菜单**: 菜单项用 `animation-delay` 交错（每项 50ms），`transform: translateY(-8px)` → `translateY(0)`。

---

## Step 4: HeroCarousel 关键实现

```tsx
// 幻灯片切换核心逻辑
const goTo = (index: number) => {
  setActiveIndex(index)
  resetAutoPlay()  // 重置 5s 计时器
}

// CSS 过渡（非 JS 动画）
// .hp-carousel-slide { transition: transform 500ms ease-in-out, opacity 500ms ease-in-out; }
// .hp-carousel-slide--active { transform: translateX(0); opacity: 1; }
// .hp-carousel-slide--prev  { transform: translateX(-100%); opacity: 0; }
// .hp-carousel-slide--next  { transform: translateX(100%); opacity: 0; }

// 幻灯片内文字交错淡入（每张 slide 进入时重置动画）
// .hp-slide-headline { animation: slideReveal 400ms ease-out both; }
// .hp-slide-subline  { animation: slideReveal 400ms ease-out 80ms both; }
// .hp-slide-cta      { animation: slideReveal 400ms ease-out 160ms both; }

// @keyframes slideReveal {
//   from { opacity: 0; transform: translateY(20px); }
//   to   { opacity: 1; transform: translateY(0); }
// }
```

---

## Step 5–8: Scroll Reveal 通用 Hook

```tsx
// Frontend/src/features/homepage/components/useScrollReveal.ts
// 供所有 Section 组件使用

export function useScrollReveal(threshold = 0.15) {
  const ref = useRef<HTMLElement>(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
          observer.disconnect()  // 只触发一次
        }
      },
      { threshold }
    )
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [threshold])

  return { ref, isVisible }
}

// 用法：
// const { ref, isVisible } = useScrollReveal()
// <div ref={ref} className={`hp-card ${isVisible ? 'hp-card--revealed' : ''}`}
//      style={{ '--delay': `${index * 80}ms` } as CSSProperties} />

// CSS:
// .hp-card { opacity: 0; transform: translateY(30px); transition: opacity 500ms ease, transform 500ms ease; transition-delay: var(--delay, 0ms); }
// .hp-card--revealed { opacity: 1; transform: translateY(0); }
```

---

## Step 7: 数字计数动画

```tsx
// BenefitsSection 内部 useCountUp hook
function useCountUp(target: number, duration = 1200, started: boolean) {
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (!started) return
    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 2)  // ease-out quad
      setValue(Math.round(eased * target))
      if (progress < 1) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }, [started, target, duration])

  return value
}
```

---

## Step 11: 路由注册

**文件**: `Frontend/src/routes/index.tsx`

**修改**:
```tsx
// 原来:
<Route path="/" element={<Navigate to="/dashboard" replace />} />

// 修改为:
import { HomePage } from '../features/homepage/HomePage'
// ...
<Route path="/" element={<HomePage />} />  // 公开路由，无 RouteGuard
```

⚠️ **注意**: 保留 `/dashboard` 作为认证用户的主入口，其他所有路由不变。

---

## Step 12: 验证清单

### 构建验证
```bash
cd Frontend
npx tsc --noEmit          # TypeScript 类型检查，0 错误
npm run build             # Vite 构建，0 错误
npm run lint              # ESLint，0 错误/警告
```

### 响应式视觉验证
1. 打开 DevTools → 切换到 375px（iPhone SE）→ 确认无横向滚动条，汉堡菜单正常
2. 切换到 768px（iPad）→ 确认两列布局正确
3. 切换到 1440px（桌面）→ 确认内容居中，最大宽度 1280px

### 动效完整性验证（6 类全部检查）
- [ ] 轮播图自动播放（5s 间隔），切换动画平滑（非硬切）
- [ ] 幻灯片内文字交错淡入（标题→副标题→按钮，可见延迟差）
- [ ] 滚动到痛点/功能/对比区块时，卡片交错出现（非同时出现）
- [ ] 滚动到好处区块时，数字从 0 开始计数
- [ ] 导航栏滚动后背景由透明变实色（平滑过渡）
- [ ] 所有 CTA 按钮 hover 上移 + 阴影，active 有按压感

### prefers-reduced-motion 验证
- 在 OS 系统设置开启"减少动态效果"→ 访问首页 → 确认所有动画消失但内容正常显示

### 路由验证
- 访问 `http://localhost:5173/` → 显示首页（非重定向到 /dashboard）
- 点击「立即试用」→ 跳转 `/login`（或 `/dashboard` 如已登录）
- 点击导航锚点 → 平滑滚动到对应区块

---

## `prefers-reduced-motion` 实现模板

```css
@media (prefers-reduced-motion: reduce) {
  .hp-carousel-slide,
  .hp-card,
  .hp-nav,
  .hp-slide-headline,
  .hp-slide-subline,
  .hp-slide-cta,
  [class*="hp-"] {
    animation-duration: 0.01ms !important;
    animation-delay: 0ms !important;
    transition-duration: 0.01ms !important;
    transition-delay: 0ms !important;
  }
}
```
