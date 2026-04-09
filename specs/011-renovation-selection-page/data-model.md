# Data Model - 选择装修页面与文档报价映射

## 1) ModuleDefinition（模块定义）

- **Purpose**: 定义页面可展示的业务模块。
- **Fields**:
  - `module_id` (string, required): 全局唯一标识。
  - `module_name` (string, required): 展示名称（如“主卧”“水工程”）。
  - `module_type` (enum, required): `room | water | electric | direct_cost | pending_confirmation`。
  - `visibility` (enum, required): `always | conditional`。
  - `default_selected_policy` (enum, required): `all_selected | all_unselected`。
  - `area_scope` (enum, required): `room_area | whole_home_area | manual`。
  - `source_room_key` (string, optional): 条件模块对应的房间键。
- **Validation**:
  - `module_type=direct_cost` 时，`default_selected_policy` 必须为 `all_selected`。
  - `module_type` 为 `water/electric/direct_cost` 时，`visibility` 必须为 `always`。

## 2) RenovationOption（装修选项）

- **Purpose**: 表示 XLS 中一条可报价项目。
- **Fields**:
  - `option_id` (string, required)
  - `module_id` (string, required, FK -> ModuleDefinition.module_id)
  - `item_name` (string, required)
  - `unit` (string, required): 例如 `平方米/项/套/个/米`。
  - `unit_price_customer` (number, required, >=0)
  - `base_quantity` (number, optional): 文档原始工程量（用于初始化参考）。
  - `quantity_mode` (enum, required): `area_driven | user_selectable | fixed`
  - `remarks` (string, optional)
  - `is_default_selected` (boolean, required)
- **Validation**:
  - `unit=平方米` 时，`quantity_mode` 必须为 `area_driven`。
  - 非 `平方米` 单位优先 `user_selectable`（若业务配置为固定则 `fixed`）。

## 3) RoomAliasMapping（房间别名映射）

- **Purpose**: 将分析结果房间名映射到业务房间类型。
- **Fields**:
  - `alias` (string, required): 小写标准化别名（如 `kit`）。
  - `target_room_type` (string, required): 如 `厨房`。
  - `match_mode` (enum, required): `exact | contains`。
  - `status` (enum, required): `active | pending_review`。
- **Validation**:
  - 至少包含：`masterbed -> 主卧`、`bed -> 次卧`、`kit -> 厨房`。
  - 未命中白名单且存在多候选时，必须输出 `pending_review`。

## 4) SelectionState（用户选择状态）

- **Purpose**: 记录用户在“选择装修”页的勾选和档位。
- **Fields**:
  - `selection_id` (string, required)
  - `option_id` (string, required, FK -> RenovationOption.option_id)
  - `selected` (boolean, required)
  - `tier` (enum, required): `high | medium | low`
  - `quantity` (number, required, >=0)
  - `quantity_source` (enum, required): `room_area | whole_home_area | manual | fixed`
  - `updated_at` (string datetime, required)
- **Validation**:
  - `selected=false` 时，`tier` 保留但不参与计价。
  - 非 `平方米` 项默认 `quantity=0`。
  - 当 `selected=true` 且 `quantity_source=manual` 时，数量必须大于 0。
  - 单位为 `项/套/个` 时数量必须为整数；单位为 `米` 时最多 1 位小数。

## 5) BudgetLineItem（预算明细项）

- **Purpose**: 预算页展示与汇总的最小计价单元。
- **Fields**:
  - `line_id` (string, required)
  - `option_id` (string, required)
  - `module_name` (string, required)
  - `item_name` (string, required)
  - `unit` (string, required)
  - `unit_price` (number, required, >=0)
  - `quantity` (number, required, >=0)
  - `amount` (number, required, >=0)
  - `tier` (enum, required): `high | medium | low`
  - `included` (boolean, required): 是否被计入总价（等价于 selected）
- **Validation**:
  - `amount = unit_price * quantity`，并四舍五入保留 2 位小数。
  - `included=false` 的条目不得进入最终汇总。

## 6) BudgetSummary（预算汇总）

- **Purpose**: 预算页顶部统计与入口状态控制。
- **Fields**:
  - `selected_count` (integer, required, >=0)
  - `effective_selected_count` (integer, required, >=0): 已勾选且数量 > 0 的项目数
  - `total_amount` (number, required, >=0)
  - `module_totals` (map<string, number>, required)
  - `can_enter_budget` (boolean, required)
  - `blocking_reason` (string, optional)
- **Validation**:
  - `effective_selected_count=0` 时，`can_enter_budget=false`，`blocking_reason` 必填。
  - `effective_selected_count>0` 时，`can_enter_budget=true`。

## Relationships

- `ModuleDefinition 1 - N RenovationOption`
- `RenovationOption 1 - 1 SelectionState`（当前会话视角）
- `SelectionState(selected=true) 1 - 1 BudgetLineItem`
- `BudgetLineItem N - 1 BudgetSummary`

## State Transitions

- `SelectionState.selected`: `false -> true -> false`（可反复切换）
- `SelectionState.tier`: `low <-> medium <-> high`（任意切换，不影响金额）
- `BudgetSummary.can_enter_budget`:
  - `false`（无有效计价项） -> `true`（至少一项已勾选且数量 > 0）
  - `true` -> `false`（全部取消或数量归零）
