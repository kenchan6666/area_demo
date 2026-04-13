# Implementation Plan: 公开主页（首页）

**Branch**: `014-homepage-carousel` | **Date**: 2026-04-10 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `/specs/014-homepage-carousel/spec.md`

## Summary

为"工程寶"装修管理平台新增一个对外公开的营销首页（路由 `/`），包含全宽轮播图、痛点区块、产品功能介绍、好处/数据区块、传统 vs. 工具对比区块，以及完整的丰富动效。首页为纯前端静态展示层，无后端 API 调用，采用 frontend-first 受控例外模式实现，现有路由 `/` 从重定向 `/dashboard` 改为直接渲染公开首页组件。

## Technical Context

**Language/Version**: TypeScript 5.x + React 19  
**Primary Dependencies**: React Router v6, Vite 5.x（现有），无需新增第三方依赖  
**Storage**: N/A（静态内容，无持久化需求）  
**Testing**: Vitest（现有）  
**Target Platform**: Web SPA，主流现代浏览器（Chrome/Firefox/Safari/Edge 最近两版）  
**Project Type**: Web application（frontend feature，renovation-portal 产品流）  
**Performance Goals**: 首屏内容（FCP）在 4G 网络下 < 3s；动效 60fps 流畅  
**Constraints**: 不引入第三方动画库；`IntersectionObserver` 原生实现滚动触发；`prefers-reduced-motion` 兼容；首页样式独立隔离不污染现有 CSS  
**Scale/Scope**: 单页静态营销页，约 6–8 个功能组件

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 检查项 | 状态 | 说明 |
|--------|------|------|
| 产品流声明 | **PASS** | 明确属于 `renovation-portal` 产品流 |
| 后端契约或域语义变更 | **PASS** | 无任何后端变更；首页为纯静态展示，零 API 调用 |
| Frontend-first 例外 | **PASS (Exception)** | 依据宪法 §III：feature 明确为纯展示层，不改变任何后端行为。未变更的后端边界：所有现有 Backend/ 路由与服务保持不动。Mock 契约：不适用（无 API 交互），仅有路由跳转契约（见 `contracts/routing.md`）。后续集成验证任务：当登录/注册页实现后，需验证首页 CTA 跳转行为 |
| 契约文件位置 | **PASS** | `specs/014-homepage-carousel/contracts/routing.md`（路由跳转契约） |
| 验证任务 | **PASS** | tasks.md 将包含：lint 验证、构建验证、响应式视觉测试、动效完整性检查、路由跳转验证 |
| 交付证据 | **PASS** | 至少运行 `tsc --noEmit`、`vite build`、`vitest run`；视觉测试三断点截图 |

**Re-check post-design**: 设计完成后确认无新增后端依赖，路由契约与实现一致。✓

## Project Structure

### Documentation (this feature)

```text
specs/014-homepage-carousel/
├── plan.md              ← 本文件
├── spec.md              ← 功能规格
├── research.md          ← Phase 0 输出
├── data-model.md        ← Phase 1 输出（内容数据结构）
├── quickstart.md        ← Phase 1 输出
├── contracts/
│   └── routing.md       ← 路由跳转契约
└── tasks.md             ← Phase 2 输出（/speckit.tasks 生成）
```

### Source Code (repository root)

```text
Frontend/src/
├── features/
│   └── homepage/                    # ← 新增功能模块
│       ├── HomePage.tsx             # 首页根组件（页面入口）
│       ├── homepage.css             # 首页专用样式（隔离，不污染 App.css）
│       ├── homeContent.ts           # 静态内容数据（幻灯片、功能点、痛点等）
│       └── components/
│           ├── HomepageNav.tsx      # 公开导航栏（独立于 PortalLayout）
│           ├── HeroCarousel.tsx     # 轮播图组件
│           ├── ProblemSection.tsx   # 痛点区块
│           ├── FeaturesSection.tsx  # 产品功能介绍区块
│           ├── BenefitsSection.tsx  # 好处/数据区块（含计数动画）
│           ├── ComparisonSection.tsx# 对比区块
│           ├── CtaSection.tsx       # 底部 CTA 召唤区块
│           └── HomepageFooter.tsx   # 页脚
└── routes/
    └── index.tsx                    # 修改：/ 路由指向 HomePage（公开，无 RouteGuard）
```

**Structure Decision**: 采用 Option 2 变体——仅修改前端，后端不动。新增 `features/homepage/` 功能模块遵循现有 `features/` 分层惯例。首页使用独立布局（不套 `PortalLayoutMobile`），因为首页是公开营销页，不需要侧边栏和认证 shell。

## Complexity Tracking

> 无 Constitution Check 违规，本节为空。
