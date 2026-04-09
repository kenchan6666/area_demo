# Quickstart - 选择装修页面与文档报价映射

## 1. 启动项目

### Backend

```powershell
cd C:\Users\yat nam\action-p\Backend
poetry run python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend

```powershell
cd C:\Users\yat nam\action-p\Frontend
npm run dev
```

## 2. 验证主流程

1. 进入“面积计算”页，完成一次分析并得到房间结果。
2. 点击下一步进入“选择装修”页。
3. 检查模块显示：
   - 固定模块：水工程、电工程、直接费用（直接费用默认全选）。
   - 条件模块：仅展示分析识别到的房间模块。
4. 操作验证：
   - 勾选/取消任意装修项。
   - 勾选项可选高/中/低，切换档位不改变金额。
   - 平方米项目数量自动计算（房间项按房间面积，水电/直接费用按整屋面积）。
   - 非平方米项目默认数量为 0；勾选后必须填写数量才可计价。
   - 数量精度校验：`项/套/个` 仅整数，`米` 允许 1 位小数。
5. 入口门禁：
   - 全部取消或全部数量为 0 时，“进入预算报价”按钮应禁用并显示提示。
   - 至少存在 1 项“已勾选且数量 > 0”后按钮可点击。
6. 进入预算页后验证：
   - 仅显示已勾选项。
   - 明细包含单价、单位、数量、金额、来源模块。
   - 每项金额与总价均四舍五入保留 2 位小数。
   - 总价与明细求和一致。

## 3. 验证别名与歧义

1. 验证白名单命中：`masterbed -> 主卧`、`bed -> 次卧`、`kit -> 厨房`。
2. 构造未命中且有歧义的房间名，确认系统标记待确认，不自动静默归类。

## 4. 最小测试集合

```powershell
cd C:\Users\yat nam\action-p\Frontend
npm run lint
npm run test:unit
npm run test:integration
npm run build
```

> 若新增跨页数据契约断言，补充对应契约测试用例并在 PR 中附上结果截图或日志。

## 5. 验证结果记录（执行后填写）

- lint: [ ]（当前仓库存在既有错误：`AreaCalculationPage.tsx` 的 `react-hooks/set-state-in-effect`）
- unit tests: [x]
- integration tests: [x]
- build: [x]
