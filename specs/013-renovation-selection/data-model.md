# Data Model: 装修选项选择页

**Branch**: `013-renovation-selection` | **Date**: 2026-04-08

---

## 实体定义

### 1. `WorkRoomType`（房间工程类型枚举）

```typescript
type WorkRoomType =
  | 'master_bedroom'   // 主卧室
  | 'bedroom'          // 次卧
  | 'living_dining'    // 客厅/餐厅
  | 'kitchen'          // 厨房
  | 'bathroom'         // 卫生间
  | 'balcony'          // 阳台
  | 'all'              // 全屋固定（水电、主材等不依赖房间类型的模块）
  | 'unknown'          // 未识别
```

---

### 2. `PricingBasis`（计价方式枚举）

```typescript
type PricingBasis =
  | 'per_sqm'    // 按面积计价：总价 = 客户单价（元/平方米）× 房间面积
  | 'fixed'      // 固定价：总价 = 客户单价，不乘以面积
```

---

### 3. `RenovationItem`（单个工程项目）

```typescript
type RenovationItem = {
  id: string               // 全局唯一标识，如 "living_ceiling_gypsum"
  name: string             // 项目名称（中文）
  unit: string             // 计量单位，如 "元/平方米"、"套"、"间"、"根"
  clientUnitPrice: number  // 客户单价（per_sqm 时为元/平方米；fixed 时为固定总价）
  basis: PricingBasis      // 计价方式
  remark?: string          // 备注（来自 Excel）
}
```

**验证规则**：
- `id` 在同一模块内唯一
- `clientUnitPrice > 0`
- `basis === 'per_sqm'` 时 `unit` 必须含「平方米」或「m²」

---

### 4. `RenovationSection`（工程分区）

```typescript
type RenovationSection = {
  id: string                 // 分区标识，如 "plumbing_water"、"living_room"
  name: string               // 分区名称（中文），如 "水电工程（水部分）"、"客厅/餐厅工程"
  isFixedModule: boolean     // true = 全屋固定模块（显示在顶部）；false = 按房间显示
  roomTypes: WorkRoomType[]  // 本分区适用的房间类型；固定模块为 ['all']
  items: RenovationItem[]
}
```

**全屋固定模块**（`isFixedModule: true`，共4个）：
| id | name |
|---|---|
| `plumbing_water` | 水电工程（水部分） |
| `electrical` | 水电工程（强/弱电部分） |
| `misc` | 其他工程 |
| `main_materials` | 主材预算 |

**房间工程模块**（`isFixedModule: false`）：
| id | name | roomTypes |
|---|---|---|
| `living_room` | 客厅/餐厅工程 | `['living_dining']` |
| `master_bedroom` | 主卧室工程 | `['master_bedroom']` |
| `bedroom` | 次卧工程 | `['bedroom']` |
| `bathroom` | 卫生间工程 | `['bathroom']` |
| `kitchen` | 厨房工程 | `['kitchen']` |
| `balcony` | 阳台工程 | `['balcony']` |

---

### 5. `RoomRenovationModule`（运行时：某房间 × 某工程分区的实例）

> 这是运行时生成的视图模型，不持久化。

```typescript
type RoomRenovationModule = {
  moduleKey: string           // 唯一键，如 "living_room_0"（分区id + 房间index）
  sectionId: string           // 关联的 RenovationSection.id
  sectionName: string         // 分区名称
  roomIndex: number           // 对应 AnalyzeResponse.rooms 中的索引
  roomName: string            // 房间名称（来自分析结果）
  roomAreaSqm: number         // 房间面积（平方米，来自 AnalyzeResponse）
  items: RenovationItem[]     // 本模块可选工程项目（来自 RenovationSection.items）
}
```

全屋固定模块也用同一结构，`roomIndex = -1`，`roomName = ''`，`roomAreaSqm` 使用全屋总面积（用于按全屋面积计价的固定项目）。

---

### 6. `RenovationCheckedState`（勾选状态，运行时）

```typescript
// key 格式："{moduleKey}:{itemId}"
type RenovationCheckedState = Record<string, boolean>
```

---

### 7. `PersistedRenovationState`（localStorage 持久化结构）

```typescript
type PersistedRenovationState = {
  analysis_id: string
  checkedItems: RenovationCheckedState
  unitPreference: 'sqm' | 'sqft'
  savedAt: number   // Unix timestamp（ms）
}
```

**localStorage 键**：`renovation-selection-{analysis_id}`

**失效规则**：当 `analysis_id` 与当前分析不匹配时，清空旧缓存并重置状态。

---

### 8. `RenovationQuoteLineItem`（传入 BudgetQuotePage 的单行明细）

```typescript
type RenovationQuoteLineItem = {
  sectionName: string     // 工程分区名称
  roomName: string        // 房间名称（固定模块为空字符串）
  itemName: string        // 工程项目名称
  unit: string            // 单位
  quantity: number        // 数量（面积 sqm 或 1（固定价格项目））
  unitPrice: number       // 单价（元/平方米 或 固定总价）
  totalPrice: number      // 小计（quantity × unitPrice，已 Math.round）
  basis: PricingBasis
}
```

这是传入 `BudgetQuotePage` 的 route state 数组，用于生成「装修明细模式」报价。

---

## 状态转换

```
用户进入 /renovation
  ↓
读取 localStorage["renovation-selection-{analysis_id}"]
  → 命中且 analysis_id 匹配 → 恢复 checkedItems + unitPreference
  → 未命中或 analysis_id 不匹配 → 全部未勾选 + 默认 sqm
  ↓
用户勾选/取消勾选
  ↓
更新 checkedItems（React state）
  ↓
debounce 300ms → 写入 localStorage
  ↓
用户点击「生成报价」（至少1项已勾选）
  ↓
计算 RenovationQuoteLineItem[]
  ↓
navigate('/budget', { state: { analysis, renovationItems } })
```

---

## 与现有类型的关系

| 现有类型 | 关系 |
|---|---|
| `AnalyzeResponse` | 只读输入，提供 rooms[].name、rooms[].area_ping（平米）、analysis_id |
| `AnalyzeRoom` | 只读输入，提供 name、area_ping、area_sqft |
| `BudgetEstimateResponse` | 无依赖（budget 页面的另一路径，不影响） |

新增类型全部在 `Frontend/src/types/domain.ts` 中追加（`WorkRoomType`、`PricingBasis`、`RenovationItem`、`RenovationSection`、`RoomRenovationModule`、`PersistedRenovationState`、`RenovationQuoteLineItem`）。
