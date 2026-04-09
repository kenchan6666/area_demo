# Contract: Selection -> Budget 页面间数据契约

## Scope

定义“选择装修”页向“预算报价”页传递的数据结构与计算口径，用于前端内部流程与后续后端 API 对接的统一基线。

## Producer / Consumer

- **Producer**: `renovation-selection` 页面（用户选择完成后）
- **Consumer**: `budget` 页面（渲染明细与总价）

## Contract Payload

```json
{
  "analysis_id": "string",
  "total_area": {
    "value": 92,
    "unit": "sqft"
  },
  "modules": [
    {
      "module_id": "direct_cost",
      "module_name": "直接费用",
      "module_type": "direct_cost",
      "area_scope": "whole_home_area"
    }
  ],
  "selections": [
    {
      "option_id": "direct_cost:finished_protection",
      "module_id": "direct_cost",
      "item_name": "成品保护费",
      "unit": "平方米",
      "unit_price": 2.2,
      "tier": "medium",
      "selected": true,
      "quantity": 92,
      "quantity_source": "whole_home_area",
      "amount": 202.4
    }
  ],
  "summary": {
    "selected_count": 1,
    "effective_selected_count": 1,
    "total_amount": 202.4,
    "can_enter_budget": true
  }
}
```

## Required Rules

1. **Selection Gate**
   - `summary.effective_selected_count` 必须大于 0 才允许进入预算页。
2. **Price Source**
   - `unit_price` 必须来源于 XLS 的“客户价”。
3. **Tier Rule**
   - `tier` 仅记录用户选择，不参与金额计算。
4. **Quantity Rule**
   - 当 `unit=平方米`：
     - 房间模块使用对应房间面积（`quantity_source=room_area`）。
     - 水工程/电工程/直接费用使用整屋面积（`quantity_source=whole_home_area`）。
   - 当 `unit!=平方米`：
     - 默认数量为 `0`。
     - 勾选后必须填写数量且 `quantity > 0`。
     - 精度约束：`项/套/个` 仅整数，`米` 允许 1 位小数。
     - 使用用户可选数量（`quantity_source=manual`）或业务固定数量（`fixed`）。
5. **Amount Rule**
   - `amount = unit_price * quantity`，并四舍五入保留 2 位小数。
   - `selected=false` 的项不进入预算明细与总价。

## Validation

- `analysis_id` 不能为空。
- `modules` 与 `selections` 中的 `module_id` 必须可对应。
- `quantity` 与 `amount` 必须为非负数。
- 至少应包含固定模块定义：`water`、`electric`、`direct_cost`。
- 当出现歧义房间别名时，必须产生 `pending_confirmation` 标记，且不得静默归类。

## Error Contract

- `NO_SELECTION`: 无已选项，禁止进入预算页。
- `UNMAPPED_ROOM_ALIAS`: 出现未确认别名映射。
- `INVALID_QUANTITY`: 数量非法（负数或非数值）。
- `EMPTY_EFFECTIVE_SELECTION`: 已勾选但无有效数量（<=0）。
- `MISSING_PRICE_SOURCE`: 项目缺少客户价。
