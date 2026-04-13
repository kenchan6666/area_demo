# Data Model: Dashboard 重新设计

**Branch**: `017-dashboard-redesign` | **Date**: 2026-04-13

本 feature 为纯前端重写，无新增后端持久化。所有数据实体均在前端内存或 `localStorage` 层管理。

---

## 实体定义

### Entity 1: `DashboardProject`（项目选择器条目）

**职责**: 表示用户历史 Floorplan 分析记录中的一个项目，供项目选择器展示。

```typescript
interface DashboardProject {
  id: string            // 唯一标识符，与 UiRuntimeState.activeProjectId 对应
  name: string          // 项目名称，通常是房屋地址或用户命名
  createdAt?: string    // ISO 8601 日期字符串，可选，用于排序/展示
  thumbnailUrl?: string // Floorplan 缩略图，可选
}
```

**来源**: `ownerFixtures.ts` 中 `OwnerDashboardFixture.projects` 数组（现有 fixture 扩展）  
**切换**: 选中后调用 `setActiveProjectId(project.id)`，写入 `localStorage['owner.activeProjectId']`

---

### Entity 2: `WorkflowStepStatus`（三大流程步骤完成状态）

**职责**: 描述三个前置流程步骤各自的完成/未完成状态，以及派生的"项目未开始"标志。

```typescript
interface WorkflowStepStatus {
  areaCalcDone: boolean         // true if localStorage['active-budget-analysis'] 存在且可解析
  renovationDone: boolean       // true if localStorage['selection-to-budget-payload'] 存在且可解析
  budgetDone: boolean           // true if localStorage['budget-quote-saved'] 存在
  projectNotStarted: boolean    // 派生字段：!areaCalcDone && !renovationDone && !budgetDone
}
```

**localStorage 键映射**:

| 步骤 | localStorage 键 | 写入时机 |
|------|----------------|---------|
| 面积计算 | `active-budget-analysis` | `AreaCalculationPage` 分析成功后 |
| 选择装修方案 | `selection-to-budget-payload` | `RenovationSelectionPage` 保存选型后 |
| 预算报价 | `budget-quote-saved` | `BudgetQuotePage` 生成/确认报价后（**新增写入**） |

**读取 hook**: `useWorkflowStepStatus()` → 返回 `WorkflowStepStatus`

**边界条件**:
- JSON 解析失败 → 视为该步骤未完成（`false`）
- `localStorage` 访问抛出异常（私有模式）→ 捕获，全部返回 `false`

---

### Entity 3: `ProjectProgressSummary`（项目进度摘要）

**职责**: 饼图的计算输入，描述当前项目工序完成度。

```typescript
interface ProjectProgressSummary {
  completedCount: number   // WorkItemTimeline[].status === 'completed' 的数量
  totalCount: number       // WorkItemTimeline[] 的总长度
  completionRate: number   // completedCount / totalCount，范围 [0, 1]，totalCount===0 时为 0
  hasData: boolean         // totalCount > 0
}
```

**来源**: 
- 消费 `useProgressTrackingState()` hook 返回的 `timeline`
- 计算：`timeline.workItems.filter(w => w.status === 'completed').length`

**注意**: 当 `hasData === false` 时（时间线尚未生成），Dashboard 显示"暂无进度数据"提示，而非空白饼图。

---

### Entity 4: `DashboardViewState`（Dashboard 页面本地状态）

**职责**: 组件内部的 UI 状态，不持久化。

```typescript
interface DashboardViewState {
  progressLoading: boolean    // 进度数据加载中
  progressError: string | null  // 进度数据加载失败时的错误信息
}
```

---

## 状态转换

```
用户进入 /dashboard
  │
  ├─► 读取 localStorage['owner.activeProjectId'] → 确定 activeProjectId
  ├─► 读取 ownerFixtures.projects → 渲染项目选择器
  ├─► useWorkflowStepStatus() 读取三个 localStorage 键 → 渲染步骤状态卡片
  └─► useProgressTrackingState().generate() → 加载工序数据 → 计算 ProjectProgressSummary → 渲染饼图

用户切换项目
  │
  ├─► setActiveProjectId(newId) → store + localStorage 更新
  ├─► useWorkflowStepStatus() 重新读取（按 activeProjectId 分组，v1 共用同一组 localStorage 键）
  └─► useProgressTrackingState() 重新生成时间线（当前 mock 按 projectId 固定）
```

---

## localStorage 键一览（本 feature 涉及）

| 键名 | 类型 | 读/写 | 说明 |
|------|------|-------|------|
| `owner.activeProjectId` | `string` | 读+写 | 当前激活项目 ID，现有键 |
| `owner.locale` | `string` | 只读 | 当前语言，现有键 |
| `active-budget-analysis` | JSON object | 只读 | 面积分析结果，现有键，由 AreaCalculationPage 写入 |
| `selection-to-budget-payload` | JSON object | 只读 | 装修选型结果，现有键，由 RenovationSelectionPage 写入 |
| `budget-quote-saved` | `'1'` | 只读 | **新增**：预算已确认标记，由 BudgetQuotePage 写入 |

---

## 与现有类型的对应关系

| 本 feature 实体 | 现有代码类型 | 文件 |
|----------------|------------|------|
| `DashboardProject.id` | `UiRuntimeState.activeProjectId` | `app/store.tsx` |
| `ProjectProgressSummary` 计算自 | `WorkItemTimeline.status` | `features/progress/types/timeline.ts` |
| `WorkflowStepStatus` | 无现有类型，新建 | `features/dashboard/hooks/useWorkflowStepStatus.ts` |
