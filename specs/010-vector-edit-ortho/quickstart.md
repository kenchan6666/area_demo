# Quickstart: 矢量边界交互编辑与正交化增强

**Branch**: `010-vector-edit-ortho`  
**Date**: 2026-04-02

---

## 前置条件

- 后端服务运行中：`poetry run uvicorn app.main:app --reload --port 8000`
- 前端运行中：`npm run dev`（`Frontend/` 目录下）
- 已完成一次楼面图分析，结果页显示矢量叠加层（蓝/橙色轮廓）

---

## 验收场景 1：基础拖动编辑

1. 上传一张楼面图，输入总面积，点击「分析」
2. 分析完成后，结果页显示带矢量边界的房间叠加层
3. 点击任意房间轮廓 → 该房间高亮，侧栏显示墙段示意图
4. **验证**：选中房间的每个顶点位置出现白色/彩色圆形控制点（直径 ≥ 12px）
5. **验证**：出现「确认」「放弃」按钮

---

## 验收场景 2：拖动 + 正交吸附

1. 拖动某控制点，使对应边与水平方向成约 10° 角
2. **验证（拖动中）**：轮廓实时跟随鼠标，60fps 流畅无卡顿
3. 松开鼠标
4. **验证（松开后）**：该边自动吸附为精确水平线（视觉上无可见倾斜）
5. **验证**：吸附过程有 200ms 平滑过渡动画

---

## 验收场景 3：节点自动消除

1. 选中一个有 L 形（6 顶点）的房间
2. 拖动 L 形的内角控制点，将 L 的「凹进部分」拖至与相邻边共线
3. 松开后
4. **验证**：共线的中间控制点消失，6 顶点 → 4 顶点（变为矩形）

---

## 验收场景 4：确认后侧栏同步

1. 拖动控制点修改某房间形状后，点击「确认」
2. **验证**：侧栏「墙段示意图」立即更新为新轮廓
3. **验证**：墙段长度标注反映新形状的边长
4. **验证**：无需重新上传或重新分析

---

## 验收场景 5：放弃还原

1. 拖动控制点修改形状（不要确认）
2. 点击「放弃」
3. **验证**：轮廓恢复为分析结果的原始形状
4. **验证**：控制点消失，进入非编辑状态

---

## 验收场景 6：自相交保护

1. 将一个矩形房间的一个控制点拖到对面，使轮廓自相交（蝴蝶结形）
2. 松开鼠标
3. **验证**：「确认」按钮变灰/禁用，显示「形状无效」提示
4. 点击「放弃」正常还原

---

## 验收场景 7：后端正交化（矩形房间）

1. 使用含有轻微旋转矩形房间的楼面图（或手动 mock 一个旋转 5° 的多边形）
2. 分析完成后查看矢量叠加层
3. **验证**：矩形房间的矢量轮廓为精确 4 顶点矩形，各边为水平或垂直
4. **验证**：`simplify_polygon_to_vector` 返回的 `coordinates` 长度为 5（4 顶点 + 闭合点）

---

## 回归测试

```bash
# 后端
cd Backend
poetry run pytest tests/test_vector_region_output.py -v

# 前端构建
cd Frontend
npm run build
```

---

## 目录结构变更摘要

```
Frontend/src/features/area-calculation/
└── AreaCalculationPage.tsx   ← 新增 editDrafts state、snapAndClean、
                                recomputeWallSegments、ControlPoints 渲染、
                                确认/放弃按钮

Backend/app/services/pipeline/
└── utils.py                  ← 新增 _minimum_rotated_rectangle_ortho、
                                _pca_rotate_snap_restore；
                                simplify_polygon_to_vector 集成新步骤

Backend/tests/
├── test_vector_region_output.py   ← T047（已规划，本次补写）
└── test_ortho_upgrade.py          ← 新增：MRR + PCA 正交化升级验证
```
