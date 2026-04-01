# Quickstart: v1.1 开发与验收（003）

**Spec**: `specs/003-floorplan-v1-1-unified/spec.md`  
**Plan**: `specs/003-floorplan-v1-1-unified/plan.md`

## 1. 环境

与 v1.0 相同：`Backend` Poetry、`Frontend` npm/pnpm（按本仓库目录结构）。

## 2. 关键文档路径

| 用途 | 路径 |
|------|------|
| 权威规格 | `specs/003-floorplan-v1-1-unified/spec.md` |
| 测量政策 | `.specify/memory/measurement-calibration-policy.md` |
| 流水线 | `.specify/memory/pipeline-flow-and-issues.md` |
| Analyze 契约 | `specs/003-floorplan-v1-1-unified/contracts/analyze-v1-1.md` |
| 导出契约 | `specs/003-floorplan-v1-1-unified/contracts/export-v1-1.md` |

## 3. 后端本地验证

```powershell
cd C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend
poetry run pytest tests\ -v --tb=short
```

- 新增 v1.1 模块后：为 **关门**、**墙段邻接**、**面积/墙长换算** 各补至少一个测试文件。

## 4. 请求参数（约定）

与 `analyze-v1-1.md` 一致，例如：

- **`close_doors` 省略或 `true`（v1.1 默认）** → 验 SC-001/SC-002（`polygon` 后处理门形修复 + 长走廊不误修复）。
- `close_doors=false` → **仅兼容/对照**：与 v1.0 基线对比回归（SC-001 后半段）。
- `close_doors=true` 时，响应中应能看到 `door_closure_meta.strategy=polygon_postfix_v1`（或等价）与 `postfix_polygon_meta.applied=true`。

`total_area` + `unit`：**必填**；验 FR-006、SC-004、SC-007；缺省须 **拒绝请求**。

## 5. 前端验证

1. **同屏提交** 平面图 + 总面积后发起分析 → 选中房间 → 确认 **侧栏** 数据区 **下方** 出现 **轮廓示意图 + 长度标注**。  
2. 主图编辑边界 → 侧栏与列表 **同步**（草稿/确认规则与产品一致）。  
3. 两房共享墙样张 → 分别选中 → **同一 segment_id**、**邻接标识**、长度一致（SC-009）。

## 6. 导出验证

- 调用 `contracts/export-v1-1.md` 中的端点（实现后以代码为准）。  
- 确认 **至少 JSON 或 CSV 一种** 可下载且字段满足 003 FR-P13。

## 7. 回归清单（最小）

- [ ] `close_doors` **默认/开启**：`polygon` 后处理门修复与走廊回归（SC-001/SC-002）。  
- [ ] `close_doors=false`：与登记 v1.0 基线一致（SC-001 兼容段）。  
- [ ] 长窄走廊不误桥接（SC-002）。  
- [ ] `door_closure_meta.rejected_corridor_count` 在走廊样张中可观测（>0 或符合样张预期）。  
- [ ] `postfix_polygon_meta.ocr_remap_applied=true`（若 post-fix 改变几何）且房间名与最终区块一致。  
- [ ] 共享墙 SC-009。  
- [ ] 侧栏同源 SC-008。
