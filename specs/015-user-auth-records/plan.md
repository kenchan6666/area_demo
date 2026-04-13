# Implementation Plan: 用户认证系统与用户数据关联记录

**Branch**: `015-user-auth-records` | **Date**: 2026-04-10 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `/specs/015-user-auth-records/spec.md`

## Summary

为"工程寶"平台实现完整的用户认证系统，包含邮箱密码注册/登录、Google OAuth、密码找回，以及将面积计算与报价结果自动关联用户 ID 存入 MongoDB。此 feature 涉及前后端双侧修改，**后端优先交付**——API 契约冻结后前端方可实现。

## Technical Context

**Language/Version**: Python 3.12（Backend）; TypeScript 5.x + React 19（Frontend）  
**Primary Dependencies**:
- Backend（新增）: `passlib[bcrypt]`（密码哈希）、`python-jose[cryptography]`（JWT）、`authlib`（Google OAuth）、`httpx`（OAuth 回调 HTTP 客户端）、`fastapi-mail` 或 `aiosmtplib`（异步邮件）
- Frontend（新增）: 无新增第三方库，使用原生 `fetch` API 封装认证客户端
**Storage**: MongoDB（现有，`floorplan_analyzer` DB）— 新增 `users`、`area_records`、`quote_records` 三个集合；pymongo（现有）继续使用  
**Testing**: pytest（现有）; Vitest（前端，现有）  
**Target Platform**: Web SPA + FastAPI 服务，Linux / Windows（本地开发）  
**Project Type**: Web application — `renovation-portal` 产品流；跨触 `floorplan-analysis`（面积计算 hook）  
**Performance Goals**: 登录接口 p95 < 500ms；Token 验证中间件 p95 < 20ms（不阻塞主业务）  
**Constraints**:
- 禁止使用付费云端 Auth SaaS（Auth0、Cognito 等）
- JWT 存储使用 `httpOnly` Cookie（防 XSS），不存 `localStorage`
- 现有面积计算与报价计算逻辑**不得修改**，仅在结果返回前新增存储钩子
- 旧有 `profile_center`（SQLite）暂不迁移，新 `users`（MongoDB）为独立认证实体，后续 feature 负责关联
**Scale/Scope**: 单体 monorepo，预计早期用户规模 < 10,000，MongoDB 单实例足够

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 检查项 | 状态 | 说明 |
|--------|------|------|
| 产品流声明 | **PASS** | 主体属 `renovation-portal`；面积计算钩子跨触 `floorplan-analysis`，已在计划中明确标注 |
| 后端契约变更 | **PASS** | 新增后端路由与 MongoDB 集合，依宪法 §II 必须先冻结 API 契约再实现前端 |
| Frontend-first 例外 | **不适用** | 本 feature 涉及真实后端逻辑，不满足 frontend-first 条件；严格执行 backend-first |
| 交付顺序 | **PASS** | 计划明确：后端 auth 路由 → API 契约冻结 → 前端 auth UI；面积/报价 hook 与后端同期交付 |
| 契约文件 | **PASS** | `specs/015-user-auth-records/contracts/` 包含 auth-api.md 与 records-api.md |
| 验证任务 | **PASS** | tasks.md 将包含：后端 pytest、JWT 验证测试、前端 Vitest、路由守卫集成测试、数据隔离测试 |
| 交付证据 | **PASS** | 后端：`pytest Backend/tests/`；前端：`tsc --noEmit` + `vite build` + `vitest run` |

**Post-design re-check**: 设计完成后确认所有 API 契约字段与 MongoDB Schema 一致，无新增付费依赖。✓

## Project Structure

### Documentation (this feature)

```text
specs/015-user-auth-records/
├── plan.md              ← 本文件
├── spec.md              ← 功能规格
├── research.md          ← Phase 0 输出
├── data-model.md        ← Phase 1 输出
├── quickstart.md        ← Phase 1 输出
├── contracts/
│   ├── auth-api.md      ← Auth 端点契约
│   └── records-api.md   ← 面积/报价记录端点契约
└── tasks.md             ← Phase 2 输出（/speckit.tasks 生成）
```

### Source Code (repository root)

```text
Backend/app/
├── routers/
│   ├── auth.py               ← 新增（所有认证路由）
│   └── records.py            ← 新增（面积/报价记录存取路由）
├── services/
│   ├── auth_service.py       ← 新增（JWT 生成/验证、密码哈希、Google OAuth）
│   ├── email_service.py      ← 新增（验证邮件、重置邮件发送）
│   ├── user_store.py         ← 新增（MongoDB users 集合 CRUD）
│   └── records_store.py      ← 新增（MongoDB area_records / quote_records CRUD）
├── middleware/
│   └── auth_deps.py          ← 新增（FastAPI Depends：JWT 解析、当前用户注入）
├── models/
│   └── auth_models.py        ← 新增（User、AreaRecord、QuoteRecord Pydantic 模型）
├── routers/
│   ├── analyze.py            ← 修改：结果生成后调用 records_store 存储钩子（可选，已登录时）
│   └── budget.py             ← 修改：同上
└── core/
    └── config.py             ← 扩展：新增 JWT_SECRET、GOOGLE_CLIENT_ID/SECRET、MAIL_* 配置项

Frontend/src/
├── features/
│   ├── auth/                 ← 新增
│   │   ├── LoginPage.tsx
│   │   ├── RegisterPage.tsx
│   │   ├── ForgotPasswordPage.tsx
│   │   ├── ResetPasswordPage.tsx
│   │   ├── VerifyEmailPage.tsx
│   │   └── auth.css
│   └── onboarding/           ← 新增（注册后引导流程）
│       └── OnboardingPage.tsx
├── services/
│   └── authClient.ts         ← 新增（fetch 封装：login/register/logout/me）
├── app/
│   └── authStore.ts          ← 新增（用户状态：currentUser、isAuthenticated）
└── routes/
    ├── index.tsx             ← 修改：加入 auth 路由，更新 RouteGuard 重定向到 /login
    ├── auth.routes.tsx       ← 新增（/login、/register、/forgot-password 等）
    └── public.routes.tsx     ← 新增（/、/privacy、/terms）
```

**Structure Decision**: 采用 monorepo Option 2（backend + frontend 双侧修改）。后端严格遵循 `routers/` + `services/` + `middleware/` 分层，不改变现有 `analyze.py` 核心计算逻辑，仅在响应返回前后新增存储钩子。

## Complexity Tracking

> 无 Constitution Check 违规，本节为空。
