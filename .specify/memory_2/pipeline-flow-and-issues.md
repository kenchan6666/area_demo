# 平面图分析 Pipeline 流程与状态

**Created**: 2026-03-13  
**Updated**: 2026-03-26（Unified-only；v1.1 牆段／側欄／導出見文內「v1.1 擴展」）
**版本基线**：当前线上/已完成系统记为 **v1.0**；在不破坏默认行为前提下新增「关门、矢量编辑与墙长增强」记为 **v1.1**。

**测量标定（与 011 / 宪法 §1 一致）**：**主标定** 为 **用户输入总建筑面积**（约定口径下按房间像素/多边形面积占比分配）。**图面比例尺 OCR、墙线标定、仅依赖 `pixels_per_ft` 读尺** 列为 **日后可能实现 / legacy**，见 `.specify/memory/measurement-calibration-policy.md`。

---

## 当前路由状态

- **唯一正式路由**：Unified Pipeline
- **已移除**：legacy pipeline、demo mode fallback
- **接口表现**：无法有效处理时返回 `422`，不再回退旧路线

---

## Unified Pipeline（当前真实执行顺序）

```
POST /api/analyze (mode=verify | production)
    │
    ├─ 1. Validate (services/validators.py)
    │      文件类型、magic bytes、大小限制、基础尺寸检查
    │
    ├─ 2. Decode + Resize (services/image/)
    │      bytes_to_image → resize_to_max_side_with_scale
    │
    ├─ 3. Structure Preprocess (services/preprocess.py)
    │      （010）若啟用「關門」：此階段或緊接的結構派生中須做 **短門洞 vs 長窄走廊** 判別，僅橋接類門短缺口；預設關閉時不改基線。見 specs/010-floorplan-wall-segments/spec.md。
    │
    ├─ 4. Main Body Segmentation (services/sam_segment.py)
    │      segment_main_body：单 bbox、单主体现分割
    │
    ├─ 5. Domain Constraint (services/pipeline/domain.py)
    │      主体硬约束域裁切（mask / polygon / seed / wall map）
    │
    ├─ 6. A+B+C Room Flow (services/room/)
    │      splitter → filter → tiering → fill → semantics → validator
    │
    ├─ 7. Polygon (services/polygon.py)
    │
    ├─ 8. Naming + OCR (services/naming/* + services/ocr_scale.py)
    │
    ├─ 9. Area Resolution (services/area_calculator.py + value_resolver.py)
    │
    └─ 10. Response + Logging
```

---

## 当前模型读取规则（运行时）

主流程 `segment_main_body` 使用 **SAM2 微调路线**：

1. Tuned checkpoint（优先）
   - 环境变量：`FINETUNED_SAM2_TUNED_CKPT`
   - 否则扫描：`backend/cubicasa5k/models/sam2_floorplan*.pt`

2. Base checkpoint（必需）
   - 环境变量：`FINETUNED_SAM2_BASE_CKPT`
   - 否则默认：`backend/sam2_finetune/sam2_repo/checkpoints/sam2.1_hiera_base_plus.pt`

3. SAM2 repo 路径
   - 环境变量：`SAM2_REPO_PATH`
   - 否则默认：`backend/sam2_finetune/sam2_repo`

---

## 已落地结构变更（关键）

- 服务已按分组迁移：`analysis/`、`image/`、`ocr/`、`room/`、`pipeline/`、`naming/`
- `pipeline` 目录已实装：
  - `pipeline/main.py`
  - `pipeline/utils.py`
  - `pipeline/domain.py`
- `naming` 目录已实装：
  - `naming/lexicon.py`
  - `naming/matcher.py`
  - `naming/validator.py`

---

## 当前主要风险与运维注意

1. **模型资产缺失风险**
   - 部署时若缺 `sam2_floorplan*.pt` 或 `sam2.1_hiera_base_plus.pt`，主流程会返回空分割。

2. **跨环境路径差异**
   - 建议生产环境显式设置三项：
     - `FINETUNED_SAM2_TUNED_CKPT`
     - `FINETUNED_SAM2_BASE_CKPT`
     - `SAM2_REPO_PATH`

3. **大文件打包策略**
   - WebApp 轻量包默认不含大模型；交付时需单独补模型或使用“with_models”包。

---

## 数据流摘要（Unified）

| 阶段 | 输入 | 输出 |
|------|------|------|
| Validate | bytes | 通过 / 4xx |
| Decode/Resize | bytes, ext | image, resize_scale |
| Preprocess | image | structure image |
| Main Segmentation | image, bbox | main_mask |
| Domain Constraint | main_mask + artifacts | constrained masks/polygons |
| Room A+B+C | constrained masks | tiered + validated rooms |
| Polygon | masks | polygons |
| OCR/Naming | image, polygons | names + labels（**v1.1 主线**不以「读尺」为必备）；legacy 字段或代码路径可能仍含 scale 相关 |
| Area | polygons, names, **total_area（主）** / legacy scale | RoomSchema[]；**真实面积以用户总面积分配为主**（见 measurement-calibration-policy） |
| Response | all stage results | AnalysisResultSchema |

**v1.1 擴展（與 `specs/011-floorplan-v1-1-unified/spec.md`、契約 `specs/010-floorplan-wall-segments/contracts/analyze-v1-1.md` 對齊）**：

- **牆段**：模型層 **一段一長度**；`wall_segments`（或等價）須含 **唯一鍵** 與 **鄰接房間標識**（共享牆不重複為兩條無關記錄）。
- **前端**：主圖編輯與 **側欄輪廓示意圖 + 長度標註** 共用 **同一幾何源**；主圖改、側欄與數值表同步（草稿／已確認規則一致）。
- **導出**：v1.1 **至少實現 CSV 或 JSON 之一**（關鍵欄位見 011 FR-P13）；另一種可 v1.1.x。
