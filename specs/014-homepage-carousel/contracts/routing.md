# Contract: 首页路由与导航跳转

**Feature**: `014-homepage-carousel`  
**Contract Type**: UI 路由契约（前端路由跳转行为）  
**Date**: 2026-04-10  
**Status**: Mock-first（登录/注册页路由待确认，暂以 `/login` 占位）

---

## 概述

首页是公开路由，不需要认证。首页的所有外部跳转行为（CTA 按钮、导航登录/注册按钮）均遵循本契约。当登录/注册页正式实现后，本契约中的占位路由须更新并验证一致性。

---

## 路由变更契约

### 变更前（现有行为）

```
GET /  →  302 Navigate to /dashboard
```

### 变更后（本 feature 实现后）

```
GET /  →  200 render <HomePage /> （公开，无 RouteGuard）
```

**影响评估**: 已登录用户访问 `/` 将看到首页而非自动进入 `/dashboard`。首页 CTA 按钮负责引导已登录用户跳转 `/dashboard`，不影响其他路由。

---

## CTA 跳转契约

所有首页 CTA 按钮（「立即试用」、「免费开始」等）遵循以下跳转逻辑：

```
用户点击任意 CTA 按钮
    ├── 当前用户已认证（auth token 有效）
    │   └── → Navigate to /dashboard
    └── 当前用户未认证
        └── → Navigate to /login  （[PLACEHOLDER] 待登录页实现后确认实际路由）
```

**导航栏按钮**:

| 按钮 | 跳转目标 | 说明 |
|------|----------|------|
| 「登录」 | `/login` | 直接跳转登录页 |
| 「免费试用」/ 「注册」 | `/login?tab=register` 或 `/register` | 优先注册入口（占位，待确认） |

---

## 锚点滚动契约

首页内部导航（点击导航栏链接滚动到区块）使用 HTML `id` 锚点：

| 导航标签 | 锚点 ID | 对应区块 |
|----------|---------|----------|
| 功能介绍 | `#features` | FeaturesSection |
| 现有痛点 | `#problems` | ProblemSection |
| 我们的优势 | `#benefits` | BenefitsSection |
| 传统对比 | `#comparison` | ComparisonSection |
| 立即试用 | `#cta` | CtaSection |

**滚动行为**: `scroll-behavior: smooth`（CSS 层面）+ `element.scrollIntoView({ behavior: 'smooth', block: 'start' })`，顶部偏移补偿导航栏高度（`--nav-h: 64px`，首页导航栏独立于 Portal 导航栏）。

---

## 后续集成验证任务

当登录/注册页实现后，必须执行以下验证：

1. 点击首页所有 CTA 按钮 → 确认跳转到实际登录/注册路由（非占位 `/login`）
2. 已登录状态访问首页 → 确认 CTA 正确跳转到 `/dashboard`
3. 登录页完成后返回首页 → 确认无路由循环或异常重定向
4. 更新本契约中所有 `[PLACEHOLDER]` 标记

---

## 不在范围内

- 首页不处理认证逻辑（token 验证、刷新等）
- 首页不调用任何后端 API
- 首页不存储任何用户数据
- 登录页、注册页的具体实现不属于本 feature 范围
