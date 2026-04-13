# Research: 装修选项选择页

**Branch**: `013-renovation-selection` | **Date**: 2026-04-08

---

## 研究议题

Phase 0 从 Technical Context 中识别出的待确认项：

1. 前端路由插入方式（area-calculation → renovation → budget）
2. 价格表数据结构与内置方案
3. 房间类型匹配算法（复用或扩展既有 `detectRoomType`）
4. localStorage 持久化策略（analysis_id 绑定）
5. 单位换算逻辑（平方米 ↔ 平方尺）
6. 现有 BudgetQuotePage 接受的 route state 结构

---

## 研究结论

### 1. 路由插入方式

**Decision**: 在 `Frontend/src/routes/index.tsx` 中新增 `/renovation` 路由，位于 `/area-calculation` 与 `/budget` 之间。`AreaCalculationPage.tsx` 中原有的 `navigate('/budget', { state: { analysis } })` 改为 `navigate('/renovation', { state: { analysis } })`。`/budget` 路由本身保持不变，`RenovationSelectionPage` 完成勾选后以 `navigate('/budget', { state: { analysis, renovationItems } })` 跳转。

**Rationale**: 最小侵入改动；两个目标页面的 route state 接受方式均已基于 `location.state` + localStorage fallback，扩展兼容。

**Alternatives considered**: 弹窗/抽屉式替代路由 — 拒绝，因为项目规模较大、独立路由更易测试和导航。

---

### 2. 价格表数据结构

**Decision**: 在 `renovationData.ts` 中以 TypeScript 常量对象定义所有工程项目。数据结构为：

```typescript
type PricingBasis = 'per_sqm' | 'fixed'

type RenovationItem = {
  id: string                    // 唯一标识，如 "living_ceiling_gypsum"
  name: string                  // 项目名称
  unit: string                  // 单位，如 "元/平方米"、"套"
  clientUnitPrice: number       // 客户单价（元/平方米 或 固定总价）
  basis: PricingBasis           // per_sqm: 乘以面积; fixed: 直接显示
  remark?: string
}

type RenovationSection = {
  id: string                    // 分区标识
  name: string                  // 分区名称
  roomTypes: RoomWorkType[]     // 对应哪些房间类型（全屋固定模块为 ['all']）
  items: RenovationItem[]
}
```

所有数据来自 Excel「报价定额表」，由 spec.md 中的价格表整理，单价已换算为「每平方米」基准。

**Rationale**: 内置常量避免网络依赖，TypeScript 类型保证运行时安全，结构支持后续替换为 API 数据源。

**Alternatives considered**: JSON 文件动态 import — 可行，但无类型检查好处；后端 API 获取 — 超出当前范围（见 spec.md 假设）。

---

### 3. 房间类型匹配算法

**Decision**: 扩展 `BudgetQuotePage.tsx` 中既有的 `detectRoomType` 函数，在 `renovationData.ts` 中新增 `detectWorkRoomType` 函数，返回更细粒度的类型（区分 `master_bedroom` 和 `bedroom`）：

```typescript
type WorkRoomType = 'master_bedroom' | 'bedroom' | 'living_dining' | 'kitchen' | 'bathroom' | 'balcony' | 'unknown'
```

匹配规则：
- 含 `masterbed` / `master bed` / `主卧` → `master_bedroom`
- 含 `bed` / `bedroom` / `睡房` / `卧室` / `次卧`（非 master）→ `bedroom`
- 含 `living` / `dining` / `客厅` / `餐厅` → `living_dining`
- 含 `kitchen` / `厨房` → `kitchen`
- 含 `bathroom` / `bath` / `toilet` / `卫生间` / `厕所` → `bathroom`
- 含 `balcony` / `阳台` → `balcony`

**Rationale**: 与既有 `detectRoomType` 逻辑保持一致，避免重复定义，仅在 `master_bedroom` 上细化。

**Alternatives considered**: 用户手动映射 — 纳入未来版本，当前默认自动匹配。

---

### 4. localStorage 持久化策略

**Decision**: 使用键 `renovation-selection-{analysis_id}` 保存 JSON 格式的勾选状态：

```typescript
type PersistedRenovationState = {
  analysis_id: string
  checkedItems: Record<string, boolean>    // itemId → checked
  unitPreference: 'sqm' | 'sqft'
  savedAt: number                          // timestamp
}
```

组件挂载时，读取 `analysis_id` 对应的缓存；若 `analysis_id` 不匹配（新分析）则清空重置；用户每次勾选/取消勾选后 debounce 300ms 写入。

**Rationale**: 与 `AreaCalculationPage.tsx` 中已有的 localStorage 持久化模式一致；绑定 `analysis_id` 确保换图纸后自动重置。

---

### 5. 单位换算逻辑

**Decision**:  
- 1 平方米 = 10.7639 平方尺（港尺制，标准换算）  
- 价格表存储为「元/平方米」基准，显示时：  
  - 若单位选「元/平方尺」：单价 ÷ 10.7639，面积 × 10.7639，总价不变
- 所有金额保留整数（`Math.round`），面积保留两位小数

**Rationale**: 港澳台市场习惯使用「尺」，标准换算与港府测量方式一致。总价不变是正确的（单价和面积同时换算，乘积不变）。

---

### 6. 现有 BudgetQuotePage route state 结构

通过阅读 `BudgetQuotePage.tsx` 确认：

```typescript
// 现有接受方式
const analysisFromRoute = (location.state as { analysis?: AnalyzeResponse } | null)?.analysis
```

**Decision**: 扩展 route state，新增可选的 `renovationItems` 字段，`BudgetQuotePage` 向后兼容（若无 `renovationItems` 则沿用旧的高中低报价方式）：

```typescript
// 扩展后传入结构
navigate('/budget', {
  state: {
    analysis: AnalyzeResponse,
    renovationItems?: RenovationQuoteLineItem[]   // 新增，可选
  }
})
```

`BudgetQuotePage` 中：若 `renovationItems` 存在，则切换至「装修明细模式」展示勾选项目；若不存在，维持原有「高中低档」模式不变，确保向后兼容。
