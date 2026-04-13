# Research: 公开主页（首页）

**Branch**: `014-homepage-carousel` | **Date**: 2026-04-10  
**Status**: Complete — 所有 NEEDS CLARIFICATION 已解决

---

## 1. 路由集成策略

**Decision**: 现有 `/` 路由（`<Navigate to="/dashboard" replace />`）改为直接渲染 `<HomePage />`，无需 RouteGuard。  
**Rationale**: 首页是公开页面，任何人可访问，无需认证。已登录用户访问 `/` 时，首页 CTA 按钮通过检查 auth 状态决定跳转 `/dashboard` 还是 `/login`（登录页路由待确认，暂用 `/login` 占位）。  
**Alternatives considered**:  
- 在 `/home` 新增路由，保持 `/` → `/dashboard`：被拒，因为 `/` 是最自然的公开入口，SEO 友好。  
- 使用子域名（`marketing.xxx.com`）独立部署：被拒，增加运维复杂度，本阶段不必要。

---

## 2. 动效实现方案（无第三方库）

**Decision**: 所有动效均用原生 CSS transitions/animations + JavaScript `IntersectionObserver`，不引入 Framer Motion / GSAP / AOS 等第三方库。  
**Rationale**:  
- 项目现有规范已在 010-vector-edit-ortho 中确立"无第三方拖拽库"原则，动效同理；  
- `IntersectionObserver` 现代浏览器覆盖率 >97%，无需 polyfill；  
- CSS `@keyframes` + `transition` 对本页需求（淡入、平移、计数）完全充足；  
- 避免引入不兼容现有 CSS 体系的动画库。  
**Alternatives considered**:  
- Framer Motion：功能强大但包体积约 45kB gzip，且 React 19 兼容性需验证，被拒。  
- AOS（Animate On Scroll）：仅 scroll reveal 场景，但引入额外 CSS 类体系，与现有 CSS 变量方案冲突，被拒。

**数字计数动画实现方案**:  
```
useEffect → IntersectionObserver → 观察到目标进入视口 →
requestAnimationFrame 循环 → 线性插值从 0 到目标值 →
ease-out 缓动（t = 1 - (1-progress)²）→ 1200ms 完成
```

**轮播图实现方案**:  
- 状态：`activeIndex`（React state）  
- 切换：CSS `transform: translateX` + `opacity` transition（500ms ease-in-out）  
- 自动播放：`setInterval`（5000ms），`clearInterval` on hover/manual  
- 文字交错：每个子元素 `animation-delay` 递增 80ms

---

## 3. 响应式方案

**Decision**: 纯 CSS 媒体查询，复用现有断点逻辑（< 768px 移动端，768–1179px 平板，≥ 1180px 桌面）。  
**Rationale**: 与现有 `App.css` 中的 767px / 1180px 断点保持一致，避免首页引入不同断点导致视觉不一致。  
**Alternatives considered**: CSS Grid `auto-fill` + `minmax` 实现流式布局——适合卡片网格区块（功能介绍、痛点），将配合媒体查询一起使用。

---

## 4. 样式隔离策略

**Decision**: 首页样式全部写入 `Frontend/src/features/homepage/homepage.css`，通过在 `HomePage.tsx` 中 `import './homepage.css'` 加载。CSS 选择器全部以 `.hp-` 前缀命名（Homepage 前缀），避免与 `App.css` 中的 `.portal-*` / `.top-nav` 等类名冲突。  
**Rationale**: 现有项目使用全局 CSS + 普通类名（无 CSS Modules），因此命名空间前缀是最低成本的隔离方案。  
**CSS 变量复用**: 直接使用 `index.css` 中的 `:root` 变量（`--s-base`、`--font-display` 等），不重新定义。

---

## 5. 内容数据管理

**Decision**: 所有首页静态内容（轮播图文案、功能点、痛点描述、对比数据）集中在 `homeContent.ts` 中以 TypeScript 常量导出，组件通过 import 消费。  
**Rationale**: 规格指出"具体图片与文案由产品团队提供"，集中管理方便后续替换；同时类型安全，避免组件硬编码散乱。  
**Alternatives considered**: JSON 文件 / CMS 接入——过度设计，首期不必要，被拒。

---

## 6. SEO 元数据

**Decision**: 使用 `document.title` 设置和 `<meta>` 标签手动写入，在 `index.html` 中预设首页默认 meta，首页路由激活时不做动态修改（SPA 首页已是默认页）。  
**Rationale**: 项目无服务端渲染，SEO 覆盖范围有限，但 `<title>` 和 `<meta name="description">` 是基础必要项。  
**Alternatives considered**: React Helmet / react-helmet-async——首期非必要，避免新增依赖，被拒。

---

## 7. 品牌强调色

**Decision**: 使用温暖的深蓝绿色 `#1a6b5a`（或类似的沉稳强调色）作为首页 CTA 按钮与关键数字的品牌亮点色，以 CSS 变量 `--hp-accent` 在 `homepage.css` 中定义。  
**Rationale**: 现有 CSS 系统中 `--risk-*` 颜色为红/橙/绿语义色，不应用于 CTA。需要一个与暖灰背景形成对比、同时视觉上专业可信的强调色。深蓝绿在装修/建筑领域有信任感联想。  
**Alternatives considered**:  
- 深棕/暗金：视觉上与暖灰背景对比度不足  
- 纯黑按钮：过于简单，缺乏品牌识别度

---

## 所有 NEEDS CLARIFICATION 解决状态

| # | 问题 | 解决方案 |
|---|------|----------|
| 1 | 产品定位 | 装修报价/预算管理工具（"工程寶"） |
| 2 | CTA 目标 | 未登录→登录/注册页（`/login`），已登录→`/dashboard` |
| 3 | 页脚内容 | 标准版（版权 + 隐私政策 + 使用条款 + 社交媒体） |
| 4 | 动效方案 | 原生 CSS + IntersectionObserver，无第三方库 |
| 5 | 样式隔离 | `.hp-` 前缀命名空间 + 独立 `homepage.css` |
