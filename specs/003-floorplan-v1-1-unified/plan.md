# Implementation Plan: 平面图分析 v1.1（统一流水线与产品能力）

**Branch**: `publish-lite`（当前） / `003-floorplan-v1-1-unified`（目标功能目录）  
**Date**: 2026-03-27（与 `spec.md` 同步：**必填总建筑面积**、主流程简洁性、关门主方法改为 `polygon` 后处理、旧方案标注 legacy）  
**Spec**: `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\specs\003-floorplan-v1-1-unified\spec.md`  
**Input**: `/speckit.plan` 针对 **003** 权威总规格；`setup-plan.ps1` 因环境权限未成功，本计划 **手动等价生成**。

## Summary

交付 **003** 定义的能力：**标准路径默认启用关门**（必交付）；**显式关闭关门** 时须仍能 **复现 v1.0 基线**（对照/回归）。

**产品体验**：**主路径 = 同一提交内「平面图 + 必填总建筑面积」→ 看结果**，无多步表单向导；关门与流水线增强 **服务端默认执行**。**相对现版**：多 **一项必填**（总面积）；**可选的矢量/边界编辑**；导出宜为 **结果页附加动作**（详见 spec Clarifications 与「主流程简洁性」）。

1. **P1**：**关门必交付** — 主方法改为 **`polygon` 后处理门形修复（post-fix）**：门两侧端点直线化（突出处裁切、缺口补齐）+ 局部尖角抑制；随后以修复后几何重新生成彩色区块与面积；**v1.1 默认启用**，**显式关闭** 仅用于 v1.0 对照（FR-P01、FR-001）。  
2. **P2**：彩色透明块 + **可编辑矢量（直线+弧）** + **侧栏同源轮廓示意图与墙长标注**（FR-002～004、FR-009）。  
3. **P3**：**必填总建筑面积** 下的分房面积与各 **墙段长度**（FR-006、FR-005～008、FR-P12）；**共享墙** 单段 + **邻接房间** 元数据。  
4. **流水线增强（FR-P02～P08、P13）**：按 **发布清单** 分阶段并入 `preprocess` / `pipeline` / `room` / 响应组装；**FR-P09/P10** 可选；**FR-P11** 不纳入 v1.1。  
5. **导出（FR-P13）**：**至少一种** CSV 或 JSON（见 `contracts/export-v1-1.md`）。

策略：**标准路径默认启用关门**（必交付）；关门实现采用 **post-fix 几何修复** 而非结构早期桥接主导；旧 `closed_wall_mask` 路径保留为 **legacy 对照**；**兼容模式** 显式关闭以对照 v1.0；**功能开关与特性标志**（其他增强）；**每阶段 pytest + 固定样张**；**契约驱动前后端对齐**（`specs/003-floorplan-v1-1-unified/contracts/analyze-v1-1.md`）。  
- **`close_doors`**：API/前端默认 **`true`**（与 spec 一致）。  
- **`total_area` + `unit`**：**必填**，与图像 **同一请求**；缺失/非法须 **4xx + 明确错误**，不得静默产出标定墙长/分房面积（FR-006、`analyze-v1-1.md`）。  
- **前端**：上传区与总面积输入 **同屏或单次提交**，无多步向导。

## Technical Context

| 项 | 内容 |
|----|------|
| **Language/Version** | Python 3.12+（backend）、TypeScript + React 18+（frontend） |
| **Primary Dependencies** | FastAPI、Pydantic v2、OpenCV、NumPy、Shapely（几何）、现有 Unified `pipeline/main.py` |
| **Storage** | 无强制服务端持久化；**v1.1.0 建议** 矢量编辑态以 **前端状态** 为主，「确认」后可 **重新请求** 或后续 **PATCH**（见 `research.md`） |
| **Testing** | `poetry run pytest backend/tests/`；关门/走廊回归图；墙长基准样张；**缺省/非法 `total_area` 的 4xx** 与 **合法请求全链路** 对照用例 |
| **Target Platform** | uvicorn + 现代浏览器（与 v1.0 相同） |
| **Project Type** | 全端 Web（`backend/app` + `frontend/src`） |
| **Performance Goals** | **兼容模式（关门关闭）** 下耗时与 v1.0 **同量级**；**标准路径（关门默认开）** + 结构增强时增幅 **可测、可接受**（建议单图 P95 增幅 &lt; 30%，在 plan 执行中校准） |
| **Constraints** | 宪法 v3.0：无云 API、Unified 主路线、OCR 不影响 SAM2；v1.1 测量以 **用户提交的总建筑面积（必填、同请求）** 为唯一主标定（`measurement-calibration-policy.md` 与 003 一致） |
| **Scale/Scope** | 单图分析；十三条能力 **分里程碑** 落地，避免单次 PR 爆炸 |

## Constitution Check

*GATE: Phase 0 前必须通过；Phase 1 后复核。*

对照 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\.specify\memory\constitution.md` **v3.0**：

| 原则 | 结论 |
|------|------|
| FastAPI + Poetry、`routers/` + `services/` | ✅ 维持 |
| Unified 主路线、禁止新增 legacy fallback | ⚠ 需严格限定：legacy 仅用于 **兼容/回归显式路径**，不得进入默认主路径 |
| §1 v1.1 输出（矢量、墙段+邻接、侧栏同源、导出至少一种） | ✅ 本计划映射至 schema + 前端 + 导出路由 |
| §2 步骤 5：矢量、墙段、侧栏几何源、CSV/JSON | ✅ 在 `schemas` / `analyze` 响应组装 / `frontend` 实现 |
| OCR 不影响 SAM2；测量主线 **必填** 总建筑面积 | ✅ Step-11 不实现；请求校验见 FR-006 |
| 宪法 §2 关门位置（preprocess 早期）vs 003 新决策（`polygon` post-fix） | ❌ **当前不一致**：需在 `/speckit.constitution` 同步修宪后才能宣告 Gate 全通过 |
| 开发顺序 backend → 前端 | ✅ |
| 每步 pytest | ✅ 新增模块补 `test_*.py` |

**Phase 1 复核**：除「关门位置」条款外其余通过；`polygon` post-fix 主路径需待修宪后转为全通过。

## Project Structure

### Documentation（本功能）

```text
specs/003-floorplan-v1-1-unified/
├── spec.md
├── plan.md              # 本文件
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   ├── README.md
│   └── export-v1-1.md
└── tasks.md             # 由 /speckit.tasks 生成（本命令不创建）
```

**契约复用**：`POST /api/analyze` v1.1 请求/响应体草案见  
`specs/003-floorplan-v1-1-unified/contracts/analyze-v1-1.md`（与 003 同步维护）。

### Source Code（落地映射摘要）

| 003 能力 | 主要落点（现有仓库） |
|----------|----------------------|
| FR-006 请求校验 | `routers/analyze.py`、`schemas.py`（或等价）：**`total_area` + `unit` 必填**、范围/类型校验；失败 **不** 进入 pipeline |
| FR-P01 关门 | `services/pipeline/*` 在 `polygon` 生成后执行门形 post-fix（端点直连 + 尖角裁切 + 缺口补齐）；`close_doors` 默认 `true`；legacy `closed_wall_mask` 仅回归/兼容 |
| FR-P02～P04 | `services/image/`（resize 插值）、`preprocess.py`（纠偏、自适应阈值、形态学） |
| FR-P05～P06 | `pipeline/domain.py`、`sam_segment.py`、主体掩码后处理 |
| FR-P07 | 新建或扩展现有 wall 几何模块（霍夫、门洞缺口）；与关门 **同一几何语义** |
| FR-P08 | `services/room/` 分水岭与种子（与现有 splitter 协调或替换分支） |
| FR-P09～P10 | 规则筛选在 `room/`；OCR 增强可选 `services/ocr/` |
| FR-P12 | `area_calculator.py`、`value_resolver.py`、**新增** 墙段长度 + \(s=\sqrt{k}\) |
| FR-P13 | `routers/analyze.py` 或新 `export` router |
| FR-002～009 前端 | `frontend/src/main.tsx` + `frontend/src/app/providers.tsx`（入口与路由容器）、`frontend/src/routes/index.tsx`（路由接入）、`frontend/src/features/area-calculation/AreaCalculationPage.tsx`（主画布 + 侧栏结果区）、`frontend/src/types/domain.ts`（类型基线）并与后端 schema 对齐 |

## Release Tiers（发布清单建议）

> 与 **003 Assumptions**「由发布清单划定」一致；可在 `tasks.md` 中拆为里程碑。

| Tier | 内容 | 验收锚点 |
|------|------|----------|
| **M0** | 契约字段 + Pydantic schema + 前端类型；**请求体** 强制 **`total_area`/`unit`**；**JSON 响应扩展**（`analysis_version`、可选 `vector_region`、`measurements`） | 契约测试；缺字段 **4xx** 单测 |
| **M1** | **FR-P01** 关门（`polygon` post-fix 主路径 + legacy 标注）+ 回归 SC-001/SC-002（合法请求均带 **标定用总面积**） | pytest + 固定图 |
| **M2** | **矢量边界**（mask→矢量最小版：折线；弧可二期）+ 主图编辑 + **FR-P12** 墙长/面积（**依赖** 已校验总面积） | SC-003、SC-004 |
| **M3** | **FR-009** 侧栏示意图 + 标注同步 | SC-008 |
| **M4** | **共享墙** `segment_id` + `neighbor_*` | SC-009 |
| **M5** | **FR-P13** 导出 **JSON 或 CSV 其一** | 手动 + 自动化下载测 |
| **M6+** | FR-P02～P08 逐项增强、IoU **SC-006** 阈值达标 | 多样张集 |

## Implementation Phases（工作计划）

### Phase 0 — Research（产出 `research.md`）

- 已定稿技术选择：插值策略、纠偏（霍夫/主成分）、分水岭与现有 A+B+C 的 **衔接策略**、**segment_id** 生成、**邻接墙** 由房间多边形求交、导出格式优先级、编辑持久化 **首版客户端**，以及 **`polygon` 后处理门形修复主路径** 与 **OCR 映射重算** 约束。

### Phase 1 — Design（产出 `data-model.md`、`contracts/`、`quickstart.md`）

- 实体与字段见 `data-model.md`。  
- 导出 API 见 `contracts/export-v1-1.md`。  
- `quickstart.md`：**同屏** 图+总面积提交；**缺总面积 4xx**；默认启用关门（post-fix）下的验收；**`close_doors=false`** 跑 v1.0 对照；侧栏与共享墙验收。

### Phase 2 — Execution（由 `/speckit.tasks` 拆解）

- 不在本文件展开 WBS；见后续 `tasks.md`。

## Risks & Mitigations

| 风险 | 缓解 |
|------|------|
| 矢量与 mask 双轨不一致 | **单一数据源**：以后端 `vector_region` 或前端自算但必须与 `polygon` 可互相校验 |
| 共享墙拓扑错误 | 单元测试：两矩形邻接样张；`segment_id` 在两侧房间 **一致** |
| post-fix 后 OCR 名字错位 | post-fix 完成后重跑文本-房间归属；禁止“旧映射+新几何”混用 |
| 侧栏标签重叠 | 003 已允许缩放/简化标签；实现时预留 `label_mode` |
| 流水线大改拖垮回归 | 除 **关门默认开** 与 **总面积必填** 外，其余增强可用 **特性标志** 默认关；每 FR-P* 独立开关或 `PIPELINE_V11_FLAGS` 配置 |
| 前端漏传总面积导致静默错数 | 后端 **硬校验** + 前端 **同屏必填** + 契约测试双保险（FR-006） |
| 关门误桥接长窄走廊 | 三层判定中的 **拓扑安全阀一票否决** + 固定走廊样张回归（SC-002） |

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|--------------------------------------|
| None | — | — |

## Agent Context Script

- 已尝试执行 `.specify/scripts/powershell/update-agent-context.ps1 -AgentType cursor-agent` 时，若因路径/权限失败，**手动**将本计划摘要记入团队所用 Agent 上下文即可。

## Completion

- **IMPL_PLAN**: `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\specs\003-floorplan-v1-1-unified\plan.md`  
- **Artifacts**: `research.md`、`data-model.md`、`quickstart.md`、`contracts/README.md`、`contracts/export-v1-1.md`  
- **Next**: `/speckit.tasks` 基于本 plan 生成 `tasks.md`；实现时以 **003 spec** + **analyze-v1-1.md** 为验收依据。
