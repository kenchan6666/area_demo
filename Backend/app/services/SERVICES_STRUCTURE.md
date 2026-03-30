# Services Structure (Unified Route)

当前 `app/services` 采用“分组子包优先”策略：

- `analysis/`: 分析结果持久化与日志
- `pipeline/`: unified 主流程（`main`）+ 领域约束（`domain`）+ 公共工具（`utils`）
- `image/`: 图像加载、缩放、预处理
- `ocr/`: OCR provider 与 OCR 执行
- `room/`: 房间切分、填充、tiering、语义、验证
- `naming/`: 房间名称词典、匹配与文本校验

## Why this structure

- 降低 `services` 顶层模块数量带来的认知负担
- 让导入路径与目录语义一致（例如 `app.services.pipeline.*`）
- 让后续物理移动实现文件时，调用方无需再次大改

## Migration rule

新代码优先从分组包导入，例如：

- `from app.services.pipeline import run_unified_pipeline_production`
- `from app.services.analysis import create_log_entry`
- `from app.services.image import bytes_to_image`
- `from app.services.naming.lexicon import match_room_name_to_lexicon`

尽量避免新增 `app.services.<root_module>` 形式导入，优先走子包路径。

## File Responsibilities

### analysis/

- `analysis/__init__.py`: 导出分析存储与日志能力
- `analysis/logging.py`: 写分析日志（阶段耗时、状态、错误信息）
- `analysis/storage.py`: 分析结果持久化、按 `analysis_id` 查询、过期清理

### image/

- `image/__init__.py`: 图像能力统一导出入口
- `image/decoder.py`: 上传字节流解码（png/jpg/jpeg/pdf）
- `image/resize.py`: 缩放、按最长边约束、低分辨率放大

### ocr/

- `ocr/__init__.py`: OCR 子模块统一导出
- `ocr/provider.py`: OCR provider 选择与调用门面
- `ocr/google_cloud.py`: Google Cloud OCR 实现
- `ocr/types.py`: OCR 候选数据结构定义

### room/

- `room/__init__.py`: 房间分割能力统一导出
- `room/splitter.py`: 主体区域切分为房间候选
- `room/tiering.py`: 候选分层（strong/large/small/unresolved）
- `room/fill.py`: 基于 seed 的墙体约束生长填充
- `room/merge.py`: 相邻 large/open 候选合并
- `room/semantics.py`: 房间语义分类与角色判断
- `room/validator.py`: 候选有效性验证与高低置信分层

### pipeline/

- `pipeline/__init__.py`: unified pipeline 对外导出入口
- `pipeline/main.py`: unified 主流程编排（verify/production）
- `pipeline/utils.py`: 流程级通用工具（命名合并、后处理）
- `pipeline/domain.py`: 主体硬约束域裁剪、防越界约束

### naming/

- `naming/__init__.py`: 命名能力统一导出
- `naming/lexicon.py`: 房间词典匹配、标准名映射、语义 hint
- `naming/matcher.py`: OCR 文本与 polygon 匹配（三层策略）
- `naming/validator.py`: OCR 文本有效性校验（过滤垃圾标签）

### Root-Level Functional Modules

以下模块仍在 `app/services` 根目录，属于跨分组或核心功能：

- `area_calculator.py`: 面积计算与总面积比例分配
- `value_resolver.py`: 面积来源优先级决策（OCR/几何/override）
- `ocr_scale.py`: OCR 主入口（比例尺与房间标签抽取）
- `label_seed.py`: 标签驱动 seed 生成与融合
- `sam_segment.py`: 主体分割（SAM 相关）
- `wall_map.py`: 墙体图构建、门洞桥接等结构逻辑
- `splitter_params.py`: 按图纸类型选择切分参数
- `floorplan_classifier.py`: 图纸类型判别
- `room_seed.py`: seed 结构定义与生成辅助
- `preprocess.py`: 图像结构预处理
- `polygon.py`: mask/polygon 转换
- `proposal_boxes.py`: proposal box 生成辅助
- `validators.py`: 上传与请求参数校验
- `llm_refine.py`: LLM 结果修正辅助
- `__init__.py`: services 包标识

