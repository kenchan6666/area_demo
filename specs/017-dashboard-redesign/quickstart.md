# Quickstart: Dashboard 重新设计

**Branch**: `017-dashboard-redesign` | **Date**: 2026-04-13

---

## 环境前提

```bash
# 确认在正确分支
git checkout 017-dashboard-redesign

# 前端依赖（如未安装）
cd Frontend
npm install

# 启动前端开发服务器
npm run dev
# 访问 http://localhost:5173/dashboard
```

---

## 开发顺序

按以下顺序实现，每步均可独立验证：

### Step 1：新增 i18n key（messages.ts）

在 `Frontend/src/i18n/messages.ts` 的 `messages.ui` 对象中新增以下 key：

```typescript
// Dashboard 重新设计相关 i18n key
dashboardSelectProject:        { 'zh-HK': '選擇項目', 'zh-CN': '选择项目', en: 'Select Project' },
dashboardProjectNotStarted:    { 'zh-HK': '項目未開始', 'zh-CN': '项目未开始', en: 'Not Started' },
dashboardCompletedOf:          { 'zh-HK': '已完成 {n} 項 / 共 {m} 項', 'zh-CN': '已完成 {n} 项 / 共 {m} 项', en: '{n} of {m} Completed' },
dashboardNoProgressData:       { 'zh-HK': '暫無進度數據', 'zh-CN': '暂无进度数据', en: 'No Progress Data' },
dashboardStepAreaCalc:         { 'zh-HK': '面積計算', 'zh-CN': '面积计算', en: 'Area Calculation' },
dashboardStepRenovation:       { 'zh-HK': '選擇裝修方案', 'zh-CN': '选择装修方案', en: 'Renovation Selection' },
dashboardStepBudget:           { 'zh-HK': '預算報價', 'zh-CN': '预算报价', en: 'Budget Quote' },
dashboardStepCompleted:        { 'zh-HK': '已完成', 'zh-CN': '已完成', en: 'Completed' },
dashboardStepPending:          { 'zh-HK': '未完成', 'zh-CN': '未完成', en: 'Pending' },
dashboardViewProgress:         { 'zh-HK': '查看進度詳情', 'zh-CN': '查看进度详情', en: 'View Progress Details' },
dashboardNoProject:            { 'zh-HK': '暫無項目，請先上傳並分析平面圖', 'zh-CN': '暂无项目，请先上传并分析平面图', en: 'No projects yet. Start by uploading a floor plan.' },
dashboardGoToAreaCalc:         { 'zh-HK': '前往面積計算', 'zh-CN': '前往面积计算', en: 'Go to Area Calculation' },
```

**注意**：`dashboardCompletedOf` 中的 `{n}` / `{m}` 占位符由组件在运行时替换（字符串替换，非模板引擎）。

---

### Step 2：新增 `useWorkflowStepStatus` hook

新建 `Frontend/src/features/dashboard/hooks/useWorkflowStepStatus.ts`：

```typescript
import type { WorkflowStepStatus } from '../../../../../specs/017-dashboard-redesign/contracts/workflow-step-status.contract'

const KEYS = {
  areaCalc: 'active-budget-analysis',
  renovation: 'selection-to-budget-payload',
  budget: 'budget-quote-saved',
}

function safeGetJson(key: string): boolean {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return false
    JSON.parse(raw)
    return true
  } catch {
    return false
  }
}

export function useWorkflowStepStatus(): WorkflowStepStatus {
  const areaCalcDone = safeGetJson(KEYS.areaCalc)
  const renovationDone = safeGetJson(KEYS.renovation)
  const budgetDone = localStorage.getItem(KEYS.budget) === '1'
  return {
    areaCalcDone,
    renovationDone,
    budgetDone,
    projectNotStarted: !areaCalcDone && !renovationDone && !budgetDone,
  }
}
```

**注意**：契约类型 `WorkflowStepStatus` 由 `specs/` 目录的 contract 文件定义，实现时复制类型定义到 hook 文件（spec 目录不在运行时 bundle 中）。

---

### Step 3：新增组件（三个）

**a) `ProjectSelectorPanel.tsx`**

- Props: `projects: DashboardProject[]`, `activeId: string`, `onSelect: (id: string) => void`
- 渲染下拉选择器或列表，高亮当前激活项目
- 无项目时渲染空状态引导

**b) `ProjectProgressPie.tsx`**

- Props: `summary: ProjectProgressSummary`, `stepStatus: WorkflowStepStatus`, `locale: SupportedLocale`
- 渲染原生 SVG 环形图（两色：已完成用主色，未完成用灰色）
- 饼图中央显示完成百分比
- 旁边显示：`projectNotStarted` → "项目未开始"；否则 → "已完成 N 项 / 共 M 项"
- `!summary.hasData` → 显示"暂无进度数据"提示，不渲染饼图

SVG 环形图参考实现（约 30 行）：
```tsx
const RADIUS = 40
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const dashArray = `${summary.completionRate * CIRCUMFERENCE} ${CIRCUMFERENCE}`

<svg viewBox="0 0 100 100" width="120" height="120">
  {/* 背景圆 */}
  <circle cx="50" cy="50" r={RADIUS} fill="none" stroke="var(--b-200)" strokeWidth="12" />
  {/* 进度弧 */}
  <circle
    cx="50" cy="50" r={RADIUS}
    fill="none"
    stroke="var(--brand-primary)"
    strokeWidth="12"
    strokeDasharray={dashArray}
    strokeDashoffset={CIRCUMFERENCE * 0.25}  /* 从顶部开始 */
    strokeLinecap="round"
    transform="rotate(-90 50 50)"
  />
  {/* 中央文字 */}
  <text x="50" y="54" textAnchor="middle" fontSize="18" fontWeight="bold">
    {Math.round(summary.completionRate * 100)}%
  </text>
</svg>
```

**c) `WorkflowStepList.tsx`**

- Props: `stepStatus: WorkflowStepStatus`, `locale: SupportedLocale`
- 渲染三个步骤行，每行：步骤名 + 完成图标（✓）或未完成图标（○）
- 点击每行跳转到对应路由（`/area-calculation`、`/renovation-selection`、`/budget`）
- 使用 `useNavigate()` 进行跳转

---

### Step 4：重写 `OwnerDashboardPage.tsx`

- 移除全部现有内容（`OwnerSummaryCards`、`ChatbotMobilePanel`、`RiskBanner`、`ContractorInfoCard` 等）
- 组合三个新组件：`ProjectSelectorPanel` + `ProjectProgressPie` + `WorkflowStepList`
- 添加"查看进度详情"按钮，跳转到 `/progress`
- 保留现有 `OwnerTopNav`（语言切换）
- 布局：
  - 顶部：项目选择器
  - 中部：饼图 + 摘要（左右或上下）
  - 底部：三步流程列表

---

### Step 5：在 `BudgetQuotePage` 新增保存标记（最小改动）

在 `BudgetQuotePage.tsx` 中，找到报价生成/确认的逻辑，添加一行：

```typescript
localStorage.setItem('budget-quote-saved', '1')
```

---

### Step 6：验证

```bash
# TypeScript 类型检查
cd Frontend
npx tsc --noEmit

# Lint
npm run lint

# 开发服务器验证
npm run dev
```

**手动验证步骤**:
1. 清空 localStorage，打开 `/dashboard` → 饼图全灰，三步均未完成，摘要显示"项目未开始"
2. 访问 `/area-calculation` 完成一次分析 → 回到 `/dashboard`，步骤①显示 ✓
3. 访问 `/renovation-selection` 保存选型 → 步骤②显示 ✓
4. 访问 `/budget` 生成报价 → 步骤③显示 ✓，摘要从"项目未开始"变为"已完成 N 项 / 共 M 项"
5. 切换语言 → 所有文案跟随切换

---

## 关键文件位置

| 文件 | 路径 |
|------|------|
| 主页面 | `Frontend/src/features/dashboard/OwnerDashboardPage.tsx` |
| 项目选择器 | `Frontend/src/features/dashboard/components/ProjectSelectorPanel.tsx` |
| 饼图组件 | `Frontend/src/features/dashboard/components/ProjectProgressPie.tsx` |
| 步骤列表 | `Frontend/src/features/dashboard/components/WorkflowStepList.tsx` |
| 步骤状态 hook | `Frontend/src/features/dashboard/hooks/useWorkflowStepStatus.ts` |
| Fixture 数据 | `Frontend/src/features/dashboard/ownerFixtures.ts` |
| I18n 消息 | `Frontend/src/i18n/messages.ts` |
| 预算页（修改） | `Frontend/src/features/budget/BudgetQuotePage.tsx` |
| 数据契约 | `specs/017-dashboard-redesign/contracts/` |
