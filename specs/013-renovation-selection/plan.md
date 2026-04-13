# Implementation Plan: 装修选项选择页

**Branch**: `013-renovation-selection` | **Date**: 2026-04-08 | **Spec**: [spec.md](./spec.md)

## Summary

在面积计算页（`/area-calculation`）跳转至预算报价页（`/budget`）之间，插入一个全新的装修项目选择页（`/renovation`）。该页面纯前端实现，价格表内置于代码中，不需要后端变更。用户可按房间和工程类别逐项勾选，系统根据 `AnalyzeResponse` 中各房间的分析面积自动计算小计，支持「元/平方米」↔「元/平方尺」切换，勾选结果持久化至 localStorage（与 analysis_id 绑定），点击「生成报价」将选中项目以 route state 传入现有预算报价页。

---

## Technical Context

**Language/Version**: TypeScript 5.x  
**Primary Dependencies**: React 18, React Router DOM v6, Vite 5, CSS Modules（项目既有模式）  
**Storage**: localStorage（与 analysis_id 绑定持久化，非跨设备）  
**Testing**: Vitest + @testing-library/react（既有 lint/build 验证）  
**Target Platform**: Web 浏览器（桌面优先，响应式兼容手机）  
**Project Type**: Web application — frontend feature module  
**Performance Goals**: 页面首屏渲染 < 1s（无网络请求，纯本地数据）  
**Constraints**: 无额外依赖，不引入外部价格 API；价格表以常量形式内置前端  
**Scale/Scope**: 单页，约 4–6 个全屋固定模块 + 最多 8 个房间模块，约 60–80 个可勾选工程项目

---

## Constitution Check

> 宪法版本 4.0.0

| 问题 | 答案 |
|---|---|
| 1. 所属产品流 | `renovation-portal` |
| 2. 是否变更 backend 契约或关键域语义 | **否**。价格表内置前端常量，AnalyzeResponse 结构不变，路由 state 结构仅扩展不破坏现有字段 |
| 3. 是否采用 frontend-first 例外 | **PASS (Exception)**。依据 § III 条：本 feature 为纯展示/交互层，mock-first 验证，不改变后端行为。未变更后端边界：`/api/analysis/*` 不变；后端计算逻辑不变；AnalyzeResponse schema 不变。Mock 契约位置：`specs/013-renovation-selection/contracts/`。后续真实集成验证任务：Task T-09（契约一致性验证，见 tasks.md）。 |
| 4. 契约文件位置 | `specs/013-renovation-selection/contracts/renovation-selection.contract.md` |
| 5. 验证任务与交付证据 | lint pass + build pass + 手动端到端测试（见 quickstart.md）；契约一致性验证任务 T-09 |

**Gate 结论**：PASS (Exception) — frontend-first 受控例外，符合 § III 要求。

---

## Project Structure

### Documentation (this feature)

```text
specs/013-renovation-selection/
├── plan.md              # 本文件
├── research.md          # Phase 0 输出
├── data-model.md        # Phase 1 输出
├── quickstart.md        # Phase 1 输出
├── contracts/
│   └── renovation-selection.contract.md
└── tasks.md             # Phase 2 输出（由 /speckit.tasks 生成）
```

### Source Code

```text
Frontend/src/features/renovation/
├── RenovationSelectionPage.tsx   # 主页面组件
├── renovationData.ts             # 内置价格表常量 & 房间映射逻辑
├── renovationSelection.css       # 页面专属样式
└── components/
    ├── FixedModuleSection.tsx    # 全屋固定模块区（顶部）
    ├── RoomModuleSection.tsx     # 单房间工程模块
    └── ItemRow.tsx               # 单工程项目行（含复选框 + 展开）

Frontend/src/routes/index.tsx     # 新增 /renovation 路由
Frontend/src/types/domain.ts      # 新增 RenovationSelection 相关类型
```

**Structure Decision**：采用 Option 2（Web application，frontend only）。遵循既有 `features/` 分层规范，新建独立 `renovation/` 功能模块，不修改 `area-calculation/` 或 `budget/` 功能模块内部逻辑，仅修改 routes 和 domain types。

---

## Complexity Tracking

> 无 Constitution Check 违规，本节为空。
