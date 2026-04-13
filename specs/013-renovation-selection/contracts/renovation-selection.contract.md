# Contract: 装修选项选择页

**Branch**: `013-renovation-selection` | **Date**: 2026-04-08  
**Contract Type**: Frontend Route State Contract（Mock-first）  
**Status**: Mock — 可替换为真实 API，字段结构已固定

---

## 概述

本 feature 为纯前端实现，无新增后端 API。契约范围：

1. **入口 route state**：从 `AreaCalculationPage` 传入 `RenovationSelectionPage` 的数据
2. **出口 route state**：从 `RenovationSelectionPage` 传入 `BudgetQuotePage` 的数据
3. **localStorage 持久化格式**：在客户端保存勾选状态的键值结构

---

## Contract 1：入口 Route State（area-calculation → renovation）

### 路由

```
navigate('/renovation', { state: { analysis: AnalyzeResponse } })
```

### 数据结构

```typescript
// location.state 类型
interface RenovationEntryState {
  analysis: AnalyzeResponse   // 完整分析结果，来自后端 /api/analyze 响应
}
```

### `AnalyzeResponse` 中本页面依赖的字段

| 字段 | 类型 | 用途 |
|---|---|---|
| `analysis_id` | `string` | localStorage 持久化键的一部分 |
| `rooms[].name` | `string` | 房间类型自动匹配 |
| `rooms[].area_ping` | `number` | 面积计算（坪，1坪 ≈ 3.306平方米）|
| `rooms[].area_sqft` | `number` | 面积（平方尺）|
| `total_area_ping` | `number` | 全屋固定项目按全屋面积计算时使用 |
| `total_area_sqft` | `number` | 全屋固定项目按全屋面积计算时使用 |

> **注意**：`area_ping` 单位为「坪」（台湾/港澳用）。  
> 1 坪 = 3.30579 平方米。页面内部统一换算为平方米（`area_sqm = area_ping × 3.30579`）后计算。

### 降级处理

若 `location.state` 为空，尝试从 localStorage 读取 `active-budget-analysis` 键（与 `BudgetQuotePage` 共用的 fallback 键）。若仍为空，显示「请先完成平面图分析」提示并跳转回 `/area-calculation`。

---

## Contract 2：出口 Route State（renovation → budget）

### 路由

```
navigate('/budget', {
  state: {
    analysis: AnalyzeResponse,
    renovationItems: RenovationQuoteLineItem[]
  }
})
```

### `RenovationQuoteLineItem` 字段定义

```typescript
interface RenovationQuoteLineItem {
  sectionName: string     // 工程分区名称，如 "客厅/餐厅工程"
  roomName: string        // 房间名称，如 "Living Room"；全屋固定模块为空字符串 ""
  itemName: string        // 工程项目名称，如 "石膏板吊顶"
  unit: string            // 单位，如 "元/平方米"、"套"
  quantity: number        // 数量：per_sqm 项目为房间面积（平方米）；fixed 项目为 1
  unitPrice: number       // 单价（元/平方米 或 固定总价）
  totalPrice: number      // 小计 = Math.round(quantity × unitPrice)
  basis: 'per_sqm' | 'fixed'
}
```

### 约束

- 数组仅包含**已勾选**的项目（`checked === true`）
- 数组为空时「生成报价」按钮不可点击，不会触发跳转
- `totalPrice` 在传输时已计算完成，`BudgetQuotePage` 直接展示，不重新计算
- `unitPrice` 以「元/平方米」为基准存储，不受页面单位切换影响（切换仅影响显示）

### BudgetQuotePage 向后兼容规则

```typescript
// BudgetQuotePage 判断逻辑
if (locationState?.renovationItems && locationState.renovationItems.length > 0) {
  // 装修明细模式：展示 RenovationQuoteLineItem[] 分类汇总
} else {
  // 高中低档模式：维持原有逻辑不变
}
```

---

## Contract 3：localStorage 持久化格式

### 键名

```
renovation-selection-{analysis_id}
```

### 值结构

```typescript
interface PersistedRenovationState {
  analysis_id: string
  checkedItems: Record<string, boolean>   // key: "{moduleKey}:{itemId}"，value: 是否勾选
  unitPreference: 'sqm' | 'sqft'
  savedAt: number   // Date.now()（毫秒时间戳）
}
```

### `checkedItems` 键格式示例

```
"living_room_0:living_ceiling_gypsum"     → 客厅模块第0间，石膏板吊顶，已勾选
"bathroom_1:bathroom_waterproof_floor"    → 卫生间模块第1间，地面防水，未勾选
"plumbing_water_fixed:plumbing_ppr_kit"   → 全屋水电（水）模块，金牛PPR，已勾选
```

### 读取规则

1. 组件挂载时，读取 `renovation-selection-{current_analysis_id}`
2. 若找到且 `savedAt` 在 30 天以内 → 恢复 `checkedItems` 和 `unitPreference`
3. 若未找到或 `analysis_id` 不匹配 → 清空旧键，重置为全部未勾选 + `sqm`
4. 每次状态变更后 debounce 300ms 写入

---

## 可替换性说明

本契约为 mock-first 实现。若未来需要服务端存储用户装修选项，只需：

1. 后端新增 `POST /api/renovation-selection` 和 `GET /api/renovation-selection/{analysis_id}` 端点，接受/返回结构与 `PersistedRenovationState` 一致
2. 前端将 localStorage 读写替换为 API 调用，`RenovationQuoteLineItem[]` 结构不变
3. `BudgetQuotePage` 的 route state 消费方式不需要修改

**契约稳定性**：`RenovationQuoteLineItem` 结构已固定，不得在未来后端化时变更字段名或类型。
