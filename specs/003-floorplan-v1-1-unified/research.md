# Research: v1.1 统一流水线与产品能力（003）

**Spec**: `specs/003-floorplan-v1-1-unified/spec.md`  
**Date**: 2026-03-27

本文件收敛 Phase 0 技术决策，替代模板中的「NEEDS CLARIFICATION」。

---

## 0. 关门实现策略（FR-P01，已定稿）

**Decision**: 采用 **`polygon` 后处理门形修复（post-fix）** 作为 v1.1 主方法：先检测门候选，再对门两侧执行端点直线化（突出处裁切、缺口补齐）与局部尖角抑制；之后用修复后几何重建彩色区块并重算面积与 OCR 归属。旧的结构早期桥接保留为 **legacy**。  
**Rationale**: 避免前处理改墙图对 seed/grow 的全链路副作用；将影响限制在最终几何层，便于可控验收与回滚。  
**Alternatives considered**: ① 结构早期选择性桥接主导（当前稳定性不足、对分房拓扑扰动大）；② 全局 `morphology close` 一刀切（长窄走廊误桥接风险高）。

### 0.1 OCR 与面积一致性约束（新增）

**Decision**: post-fix 若改变边界或拓扑，必须在同一事务内重算 `text -> room` 归属与面积分配。  
**Rationale**: 保证名字、彩色区块、面积三者一致，避免“旧 OCR 映射 + 新 polygon”的错位结果。  
**Alternatives considered**: 仅重算面积、不重算 OCR 归属 — 会出现房间名错绑，否决。

---

## 1. 缩放插值（FR-P02）

**Decision**: 缩小用 `INTER_AREA`；放大用 `INTER_CUBIC`（OpenCV）；最长边策略与 v1.0 配置对齐，仅替换插值枚举。  
**Rationale**: 缩小保边、放大平滑，符合 003 与常见 CV 实践。  
**Alternatives considered**: 全局 `INTER_LINEAR` — 墙线易糊。

---

## 2. 图像纠偏（FR-P03）

**Decision**: 优先 **霍夫直线** 估计主方向角，旋转使 **主水平/垂直簇** 对齐 ± 容差（如 3°）；失败则 **跳过纠偏** 不阻断流水线。  
**Rationale**: 户型图以正交墙为主；失败降级保 v1.0 行为。  
**Alternatives considered**: 全图 PCA 方向 — 易受家具/标注干扰。

---

## 3. 墙体图强化（FR-P04）

**Decision**: `adaptiveThreshold` + Canny（可选）+ **闭运算**；线形核 **横向/竖向各一次** 或可配置 `MORPH_RECT (w,1)/(1,h)`。  
**Rationale**: 光照不均扫描件上优于单一 `threshold`。  
**Alternatives considered**: 仅闭运算无自适应 — 暗部断裂多。

---

## 4. 分水岭与现有 Room Flow（FR-P08）

**Decision**: 在 **域约束后** 的 `wall_map` / 二值图上做 **距离变换 + 局部极大种子 + watershed**；输出与现有 **filter/tiering** 输入对齐；保留 **过小区域合并**（&lt; 房屋总面积 5% 等可配置）。  
**Rationale**: 003 明确要求分水岭；与 A+B+C 可 **串联**（分水岭产候选 mask → 再走 tiering）。  
**Alternatives considered**: 完全替换 A+B+C — 风险过大，否决首版。

---

## 5. SAM 掩码后处理与兜底（FR-P06）

**Decision**: `MORPH_OPEN` 去小噪点；`fillPoly` 或 flood fill 填 **小孔**；若主体 mask 空或面积异常，使用 **Step-05 主体框矩形掩码** 为备用。  
**Rationale**: 003 要求失败可完成流程。  
**Alternatives considered**: 无兜底直接 422 — 违反「全链路降级」。

---

## 6. 墙段 `segment_id` 与邻接房间（共享墙）

**Decision**: 对每个 **房间环** 拆边后，对 **几何重合**（距离容差 ε）的边做 **并查集/哈希**，生成全局 **`segment_id`**（建议 UUID 或 `hash(room_a, room_b, normalized_edge)`）；`neighbor_room_ids` 填 **另一侧房间**。外墙邻接列表为空。  
**Rationale**: 满足 003「一段一长度」与 SC-009。  
**Alternatives considered**: 每房间独立编号 — 无法对齐共享墙。

---

## 7. 矢量弧段首版范围

**Decision**: **M1/M2** 可先交付 **直线段链**（Shapely `simplify` + 可选 Douglas-Peucker）；**圆弧拟合** 作为 **M2+**（高曲率段 RANSAC/最小二乘圆）。  
**Rationale**: 降低首版风险；003 允许分阶段。  
**Alternatives considered**: 首版全弧 — 拟合不稳。

---

## 8. 侧栏示意图（FR-009）

**Decision**: **纯前端**：用与主图相同的 `vector_region` + `measurements.wall_segments` 在 **SVG** 中 **fit 视图盒** 绘制轮廓与标签；**不**单独请求后端渲染图。  
**Rationale**: 契约已写明；减少后端负担。  
**Alternatives considered**: 后端出 PNG — 难与编辑态同步。

---

## 9. 矢量编辑持久化（v1.1.0）

**Decision**: **首版** 编辑结果驻留 **前端状态**；用户点击「重新分析」或「应用并刷新」时 **可选** `POST /api/analyze` 带 **覆盖 polygon/vector**（若 API 扩展）或 **后续** 专用 `PATCH` — **以 tasks 阶段定最小可用路径**。  
**Rationale**: 003 未强制服务端会话库；先交付体验再持久化。  
**Alternatives considered**: 每笔画防抖写库 — 超出 Demo 范围。

---

## 10. 导出格式优先级（FR-P13）

**Decision**: **优先 JSON**（与现有 API 一致、类型简单）；**CSV** 作为 v1.1.x 或同里程碑第二 PR。发布清单写明当期格式。  
**Rationale**: 003 要求「至少一种」。  
**Alternatives considered**: 先 CSV — 需手写更多转义与嵌套墙段表达。

---

## 11. SC-006 IoU 门槛

**Decision**: **发布前由团队** 在验证集上标定具体数值（建议初始 **相对 v1.0 平均 IoU +Δ**，或绝对阈值如 **≥0.72** 仅作讨论起点）；写入 `tasks.md` 验收项。  
**Rationale**: 003 已留「团队标定」。  
**Alternatives considered**: 在 spec 写死 — 无数据支撑。
