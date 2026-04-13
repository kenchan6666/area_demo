# Quickstart: 装修选项选择页

**Branch**: `013-renovation-selection` | **Date**: 2026-04-08

---

## 环境前提

- Node.js 18+，npm / pnpm 已安装
- Backend 服务运行在 `http://localhost:8000`（或通过 Vite proxy 转发）
- Frontend dev server 运行在 `http://localhost:5173`

```bash
# 启动后端（根目录 Backend/）
cd Backend
poetry run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# 启动前端（根目录 Frontend/）
cd Frontend
npm run dev
```

---

## 实现步骤概览

### Step 1：新建 `renovationData.ts`

位置：`Frontend/src/features/renovation/renovationData.ts`

包含：
- `WorkRoomType` 类型定义
- `PricingBasis` 类型定义
- `RenovationItem` 类型定义
- `RenovationSection` 类型定义
- `RENOVATION_SECTIONS` 常量（所有工程分区 + 价格项目，来自 Excel）
- `detectWorkRoomType(roomName: string): WorkRoomType` 函数
- `buildRoomModules(analysis: AnalyzeResponse): RoomRenovationModule[]` 函数

### Step 2：新建 `RenovationSelectionPage.tsx`

位置：`Frontend/src/features/renovation/RenovationSelectionPage.tsx`

主要状态：
```typescript
const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({})
const [unitPreference, setUnitPreference] = useState<'sqm' | 'sqft'>('sqm')
```

布局结构：
```
<RenovationSelectionPage>
  ├── 页面头部：标题 + 单位切换开关 + 总计金额
  ├── 全屋固定模块区（4个：水电水、水电电、其他、主材）
  │   └── <FixedModuleSection> × 4
  ├── 房间工程模块区（根据识别结果动态生成）
  │   └── <RoomModuleSection> × N
  └── 底部操作栏：「生成报价」按钮 + 已选 N 项提示
```

### Step 3：新建 CSS 样式

位置：`Frontend/src/features/renovation/renovationSelection.css`

参考 `Frontend/src/features/budget/budgetQuote.css` 的风格。

### Step 4：注册路由

在 `Frontend/src/routes/index.tsx` 中：

```typescript
// 1. 新增 import
import { RenovationSelectionPage } from '../features/renovation/RenovationSelectionPage'

// 2. 在 /area-calculation 和 /budget 路由之间新增
<Route
  path="/renovation"
  element={
    <RouteGuard targetKey="/renovation">
      <RouteShell
        label="Renovation Selection"
        telemetryKey="renovation_selection"
        content={<RenovationSelectionPage />}
      />
    </RouteGuard>
  }
/>
```

### Step 5：修改 AreaCalculationPage 导航目标

在 `Frontend/src/features/area-calculation/AreaCalculationPage.tsx` 中：

```typescript
// 原来
navigate('/budget', { state: { analysis: result } })

// 修改为
navigate('/renovation', { state: { analysis: result } })
```

### Step 6：扩展 BudgetQuotePage 支持装修明细模式

在 `Frontend/src/features/budget/BudgetQuotePage.tsx` 中：
- 读取 `location.state?.renovationItems`
- 若存在则渲染「装修明细模式」表格
- 若不存在则维持原有高中低档模式

### Step 7：在 `domain.ts` 中追加类型

追加 `WorkRoomType`、`PricingBasis`、`RenovationItem`、`RenovationSection`、`RoomRenovationModule`、`PersistedRenovationState`、`RenovationQuoteLineItem` 类型定义。

---

## 端到端手动测试清单

### 测试场景 A：完整流程

1. 上传平面图，完成分析（识别出主卧、次卧、客厅、卫生间）
2. 点击「生成报价」→ 应跳转至 `/renovation` 页面
3. 页面顶部显示4个全屋固定模块，下方显示4个房间模块
4. 勾选「客厅/餐厅工程」→「石膏板吊顶」
5. 展开详情，验证：单价 × 面积 = 小计（保留整数）
6. 切换单位为「平方尺」，验证单价缩小 ~10.76 倍，面积扩大 ~10.76 倍，小计不变
7. 切换回「平方米」，验证数值恢复
8. 刷新页面，验证勾选状态保持不变
9. 点击「生成报价」→ 应跳转至 `/budget` 页面
10. 验证预算报价页显示已勾选项目的分类明细，总计正确

### 测试场景 B：多间次卧

1. 分析含2间卧室的平面图（非master bed）
2. 验证装修选项页中出现2个独立的次卧工程模块，面积各自不同
3. 分别勾选不同项目，验证小计各自计算

### 测试场景 C：降级处理

1. 直接访问 `/renovation`（无 route state）
2. 验证页面从 localStorage fallback 读取分析结果，或跳转回 `/area-calculation`

### 测试场景 D：新分析重置

1. 完成分析A，在装修选项页勾选若干项目
2. 返回面积计算页，上传新图纸并重新分析（analysis_id 变化）
3. 重新进入装修选项页，验证勾选状态已全部重置

### 测试场景 E：空选项保护

1. 不勾选任何项目，验证「生成报价」按钮不可点击
2. 勾选至少1项后，验证按钮可点击

---

## 构建验证

```bash
cd Frontend
npm run lint     # 应 0 error
npm run build    # 应构建成功
```

---

## 注意事项

- `area_ping` 单位为「坪」（≠ 平方米）。换算：`area_sqm = area_ping × 3.30579`
- 价格表以「元/平方米」为基准，按人民币计价（与后端 Excel 原始数据一致）
- `BudgetQuotePage` 现有的高中低档逻辑**不得删除**，仅当 `renovationItems` 存在时才进入新模式
