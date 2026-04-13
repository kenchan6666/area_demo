"""Configuration for analysis records - 002-drawing-analysis-log.
003-finetuned-sam2-floorplan: FLOORPLAN_MODELS_DIR, ROOM_NAME_MAX_DIST_RATIO,
AREA_ERROR_THRESHOLD, ANALYZE_MAX_CONCURRENT, CORS_ORIGINS, FINETUNED_SAM2_*.
015-user-auth-records: JWT_SECRET, GOOGLE_CLIENT_*, MAIL_*, APP_BASE_URL.
"""
import os
from pathlib import Path


# -----------------------------------------------------------------------------
# 015-user-auth-records: Auth 配置
# -----------------------------------------------------------------------------


def get_jwt_secret() -> str:
    val = os.environ.get("JWT_SECRET", "").strip()
    if not val:
        raise RuntimeError("JWT_SECRET 未配置，請在 .env 中設定")
    return val


def get_jwt_algorithm() -> str:
    return os.environ.get("JWT_ALGORITHM", "HS256").strip()


def get_access_token_expire_minutes() -> int:
    val = os.environ.get("ACCESS_TOKEN_EXPIRE_MINUTES", "15").strip()
    try:
        return max(1, int(val))
    except ValueError:
        return 15


def get_refresh_token_expire_days() -> int:
    val = os.environ.get("REFRESH_TOKEN_EXPIRE_DAYS", "7").strip()
    try:
        return max(1, int(val))
    except ValueError:
        return 7


def get_google_client_id() -> str:
    return os.environ.get("GOOGLE_CLIENT_ID", "").strip()


def get_google_client_secret() -> str:
    return os.environ.get("GOOGLE_CLIENT_SECRET", "").strip()


def get_google_redirect_uri() -> str:
    return os.environ.get(
        "GOOGLE_REDIRECT_URI",
        "http://localhost:8000/api/auth/google/callback",
    ).strip()


def get_app_base_url() -> str:
    return os.environ.get("APP_BASE_URL", "http://localhost:5173").strip()


def get_mail_config() -> dict:
    return {
        "MAIL_USERNAME": os.environ.get("MAIL_USERNAME", ""),
        "MAIL_PASSWORD": os.environ.get("MAIL_PASSWORD", ""),
        "MAIL_FROM": os.environ.get("MAIL_FROM", "noreply@gongchengbao.com"),
        "MAIL_SERVER": os.environ.get("MAIL_SERVER", "smtp.mailtrap.io"),
        "MAIL_PORT": int(os.environ.get("MAIL_PORT", "465")),
        "MAIL_SSL_TLS": os.environ.get("MAIL_SSL_TLS", "true").lower() == "true",
        "MAIL_STARTTLS": os.environ.get("MAIL_STARTTLS", "false").lower() == "true",
    }

# -----------------------------------------------------------------------------
# 003-finetuned-sam2-floorplan: 環境變數
# -----------------------------------------------------------------------------


def _backend_dir() -> Path:
    """backend/ 目錄（app 的父級的父級）."""
    return Path(__file__).resolve().parent.parent.parent


def get_floorplan_models_dir() -> Path:
    """
    模型目錄（微調 checkpoint、U-Net 等）。
    預設: backend/cubicasa5k/models/
    覆寫: env FLOORPLAN_MODELS_DIR
    """
    override = os.environ.get("FLOORPLAN_MODELS_DIR", "").strip()
    if override:
        return Path(override)
    return _backend_dir() / "cubicasa5k" / "models"


def get_room_name_max_dist_ratio() -> float:
    """房間名匹配最大距離閾值（相對於圖像對角線比例）。預設 0.12 (12%)，放寬以涵蓋大面積 open plan。"""
    val = os.environ.get("ROOM_NAME_MAX_DIST_RATIO", "0.12").strip()
    try:
        return float(val)
    except ValueError:
        return 0.12


def get_area_error_threshold() -> float:
    """面積誤差基準閾值（≤5%）。小面積房間可放寬。"""
    val = os.environ.get("AREA_ERROR_THRESHOLD", "0.05").strip()
    try:
        return float(val)
    except ValueError:
        return 0.05


def get_analyze_max_concurrent() -> int:
    """分析請求最大並行數。預設 2。"""
    val = os.environ.get("ANALYZE_MAX_CONCURRENT", "2").strip()
    try:
        n = int(val)
        return max(1, n) if n > 0 else 2
    except ValueError:
        return 2


def get_cors_origins() -> list[str]:
    """
    CORS 允許的來源。格式：逗號分隔，如 "http://localhost:5173,https://app.example.com"
    預設: ["*"]（開發友善）；生產應收緊。
    """
    val = os.environ.get("CORS_ORIGINS", "").strip()
    if not val:
        return ["*"]
    return [o.strip() for o in val.split(",") if o.strip()]


def get_finetuned_sam2_config() -> str | None:
    """官方 SAM2 config 路徑/名稱。預設依 sam2_repo。"""
    return os.environ.get("FINETUNED_SAM2_CONFIG", "").strip() or None


def get_finetuned_sam2_base_ckpt() -> str | None:
    """官方 SAM2 base checkpoint 路徑。"""
    return os.environ.get("FINETUNED_SAM2_BASE_CKPT", "").strip() or None


def get_finetuned_sam2_tuned_ckpt() -> str | None:
    """微調 checkpoint 路徑。空則掃描 FLOORPLAN_MODELS_DIR/sam2_floorplan*.pt。"""
    return os.environ.get("FINETUNED_SAM2_TUNED_CKPT", "").strip() or None


def get_finetuned_sam2_device() -> str:
    """SAM2 推論裝置。cuda | cpu。"""
    val = os.environ.get("FINETUNED_SAM2_DEVICE", "").strip().lower()
    if val in ("cuda", "cpu"):
        return val
    return "cuda"  # 預設嘗試 GPU


def get_sam2_repo_path() -> Path:
    """
    SAM2 倉庫路徑（用於 add sys.path、載入 build_sam2）。
    預設: backend/sam2_finetune/sam2_repo
    覆寫: env SAM2_REPO_PATH
    """
    override = os.environ.get("SAM2_REPO_PATH", "").strip()
    if override:
        return Path(override)
    return _backend_dir() / "sam2_finetune" / "sam2_repo"


# -----------------------------------------------------------------------------
# 004-fix-analysis-small-image: 小圖處理
# -----------------------------------------------------------------------------


def get_small_image_threshold() -> int:
    """任一邊 < 此值視為小圖，觸發放大與放寬參數。預設 500。"""
    val = os.environ.get("SMALL_IMAGE_THRESHOLD", "500").strip()
    try:
        return max(100, int(val))
    except ValueError:
        return 500


def get_small_image_max_side_after_upscale() -> int:
    """小圖放大後最長邊上限，避免 OOM。預設 2048。"""
    val = os.environ.get("SMALL_IMAGE_MAX_SIDE_AFTER_UPSCALE", "2048").strip()
    try:
        return max(512, min(4096, int(val)))
    except ValueError:
        return 2048


# -----------------------------------------------------------------------------
# 007-floorplan-pipeline-refactor: 新路線配置
# -----------------------------------------------------------------------------


def get_pipeline_route() -> str:
    """新路線或舊路線。new | unified | legacy。預設 new（=unified 主流程）。"""
    val = os.environ.get("PIPELINE_ROUTE", "new").strip().lower()
    if val in ("new", "unified"):
        return "new"  # 統一主流程
    return val if val == "legacy" else "new"


def get_min_room_area_px() -> int:
    """房間候選最小像素面積。預設 2000（減少碎片）。"""
    val = os.environ.get("MIN_ROOM_AREA_PX", "2000").strip()
    try:
        return max(500, int(val))
    except ValueError:
        return 2000


def get_min_aspect_ratio() -> float:
    """房間候選最小長寬比。預設 0.1。"""
    val = os.environ.get("MIN_ASPECT_RATIO", "0.1").strip()
    try:
        return max(0.01, float(val))
    except ValueError:
        return 0.1


def get_max_aspect_ratio() -> float:
    """房間候選最大長寬比。預設 10.0。"""
    val = os.environ.get("MAX_ASPECT_RATIO", "10.0").strip()
    try:
        return max(1.0, float(val))
    except ValueError:
        return 10.0


def get_ocr_provider() -> str:
    """OCR provider。current | google_cloud。預設 current。"""
    val = os.environ.get("OCR_PROVIDER", "current").strip().lower()
    return val if val in ("current", "google_cloud") else "current"


def get_scale_fallback() -> float:
    """比例尺缺失時 fallback 值（pixels per ft）。預設 50。"""
    val = os.environ.get("SCALE_FALLBACK", "50").strip()
    try:
        return max(1.0, float(val))
    except ValueError:
        return 50.0


def get_pipeline_resize_max_side() -> int:
    """統一主流程 resize 尺度，與 save_20_val 一致。預設 1024。"""
    val = os.environ.get("PIPELINE_RESIZE_MAX_SIDE", "1024").strip()
    try:
        return max(512, min(2048, int(val)))
    except ValueError:
        return 1024


def get_max_image_size() -> int:
    """最長邊上限（legacy/其他用途）。預設 2048。"""
    val = os.environ.get("MAX_IMAGE_SIZE", "2048").strip()
    try:
        return max(512, min(4096, int(val)))
    except ValueError:
        return 2048


# -----------------------------------------------------------------------------
# 007: Final room validator（房間真偽篩選）
# -----------------------------------------------------------------------------


def get_room_max_area_ratio() -> float:
    """候選面積占整圖上限。超過視為假房間（整圖/主體）。預設 0.25。"""
    val = os.environ.get("ROOM_MAX_AREA_RATIO", "0.25").strip()
    try:
        return max(0.05, min(0.5, float(val)))
    except ValueError:
        return 0.25


def get_room_min_area_ratio() -> float:
    """候選面積占整圖下限。小於視為碎片。預設 0.015（約 1.5%）。"""
    val = os.environ.get("ROOM_MIN_AREA_RATIO", "0.015").strip()
    try:
        return max(0.005, min(0.05, float(val)))
    except ValueError:
        return 0.015


def get_room_max_valid_count() -> int:
    """通過驗證後保留的最大房間數。預設 12。"""
    val = os.environ.get("ROOM_MAX_VALID_COUNT", "12").strip()
    try:
        return max(3, min(20, int(val)))
    except ValueError:
        return 12


def get_room_edge_touch_threshold_px() -> int:
    """貼邊容差（px）。邊界在此範圍內視為貼齊圖像邊緣。預設 15。"""
    val = os.environ.get("ROOM_EDGE_TOUCH_THRESHOLD_PX", "15").strip()
    try:
        return max(5, min(50, int(val)))
    except ValueError:
        return 15


def get_room_max_edge_touches() -> int:
    """若 polygon 貼住 ≥ 此數目邊界，視為整圖外框。預設 3。"""
    val = os.environ.get("ROOM_MAX_EDGE_TOUCHES", "3").strip()
    try:
        return max(2, min(4, int(val)))
    except ValueError:
        return 3


def get_room_min_compactness() -> float:
    """房間緊湊度下限：polygon.area / convex_hull.area。碎片通常 < 0.7。預設 0.75。"""
    val = os.environ.get("ROOM_MIN_COMPACTNESS", "0.75").strip()
    try:
        return max(0.5, min(0.95, float(val)))
    except ValueError:
        return 0.75


def get_room_min_main_body_ratio() -> float:
    """房間面積占主體 mask 下限。小於視為碎片。預設 0.02（2%）。"""
    val = os.environ.get("ROOM_MIN_MAIN_BODY_RATIO", "0.02").strip()
    try:
        return max(0.005, min(0.1, float(val)))
    except ValueError:
        return 0.02


def get_room_validator_aspect_max() -> float:
    """驗證階段長寬比上限。過細長視為非房間。預設 10.0（放寬以保留走廊、細長房）。"""
    val = os.environ.get("ROOM_VALIDATOR_ASPECT_MAX", "10.0").strip()
    try:
        return max(3.0, min(15.0, float(val)))
    except ValueError:
        return 10.0


def get_min_bbox_width() -> int:
    """房間候選 bbox 最小寬度（px）。用於 high_confidence 門檻。預設 45。"""
    val = os.environ.get("MIN_BBOX_WIDTH", "45").strip()
    try:
        return max(20, min(150, int(val)))
    except ValueError:
        return 45


def get_min_bbox_height() -> int:
    """房間候選 bbox 最小高度（px）。預設 45。"""
    val = os.environ.get("MIN_BBOX_HEIGHT", "45").strip()
    try:
        return max(20, min(150, int(val)))
    except ValueError:
        return 45


def get_min_short_side() -> int:
    """房間候選 bbox 短邊最小值。預設 35。"""
    val = os.environ.get("MIN_SHORT_SIDE", "35").strip()
    try:
        return max(15, min(100, int(val)))
    except ValueError:
        return 35


# -----------------------------------------------------------------------------
# 005-dual-mode-pipeline: verify 模式 resize 固定 1024
# -----------------------------------------------------------------------------

VERIFY_MODE_RESIZE_MAX_SIDE = 1024  # 固定不可配置，與訓練尺度一致


def get_verify_mode_resize_max_side() -> int:
    """verify_mode 時將圖像 resize 至最長邊此值。固定 1024。"""
    return VERIFY_MODE_RESIZE_MAX_SIDE


# -----------------------------------------------------------------------------
# 009-production-semantic-layer: 語義層面積分配配置
# -----------------------------------------------------------------------------


def get_semantic_auxiliary_in_area_allocation() -> bool:
    """auxiliary_spaces 是否參與面積分配。預設 true。"""
    val = os.environ.get("SEMANTIC_AUXILIARY_IN_AREA_ALLOCATION", "true").strip().lower()
    return val in ("1", "true", "yes")


def get_semantic_open_areas_in_area_allocation() -> bool:
    """open_areas 是否參與面積分配。預設 true。"""
    val = os.environ.get("SEMANTIC_OPEN_AREAS_IN_AREA_ALLOCATION", "true").strip().lower()
    return val in ("1", "true", "yes")


# -----------------------------------------------------------------------------
# Production 分割重構：wall_map → door bridge → room seed → constrained fill
# -----------------------------------------------------------------------------


def get_use_production_segmentation_refactor() -> bool:
    """是否啟用生產模式分割重構。預設 true。可透過 env USE_PRODUCTION_SEGMENTATION_REFACTOR=false 關閉。"""
    val = os.environ.get("USE_PRODUCTION_SEGMENTATION_REFACTOR", "true").strip().lower()
    return val not in ("0", "false", "no")


def get_door_closure_strategy() -> str:
    """
    關門策略開關：
    - v1: 既有 selective_gap_bridging_v1（預設）
    - v2: 評分+局部補洞實驗策略
    - shadow: 主流程用 v1，同時計算 v2 只記錄比較指標
    """
    val = os.environ.get("DOOR_CLOSURE_STRATEGY", "v1").strip().lower()
    if val in {"v1", "v2", "shadow"}:
        return val
    return "v1"


def get_use_yolo_door_detector() -> bool:
    """
    是否啟用 YOLO 門檢測輔助關門（post-fix 前提供門候選）。
    預設 true，可透過 USE_YOLO_DOOR_DETECTOR=false 關閉。
    """
    val = os.environ.get("USE_YOLO_DOOR_DETECTOR", "true").strip().lower()
    return val not in ("0", "false", "no")


def get_yolo_door_conf_threshold() -> float:
    """YOLO 門檢測置信度閾值。預設 0.35。"""
    val = os.environ.get("YOLO_DOOR_CONF_THRESHOLD", "0.35").strip()
    try:
        return max(0.05, min(0.95, float(val)))
    except ValueError:
        return 0.35


def get_yolo_door_model_path() -> Path:
    """
    YOLO 門檢測模型路徑。
    覆寫: env YOLO_DOOR_MODEL_PATH
    預設: Backend/floor-plan-object-detection-main/best.pt
    """
    override = os.environ.get("YOLO_DOOR_MODEL_PATH", "").strip()
    if override:
        return Path(override)
    return _backend_dir() / "floor-plan-object-detection-main" / "best.pt"


# -----------------------------------------------------------------------------
# 002: Analysis records
# -----------------------------------------------------------------------------


def get_analysis_records_dir() -> Path:
    """
    Get directory for analysis result records and logs.
    Default: backend/data/analysis_records/
    Override: env ANALYSIS_RECORDS_DIR (absolute path).
    """
    override = os.environ.get("ANALYSIS_RECORDS_DIR", "").strip()
    if override:
        return Path(override)
    # Default: resolve relative to backend/
    backend_dir = Path(__file__).resolve().parent.parent.parent
    return backend_dir / "data" / "analysis_records"


def get_logs_dir() -> Path:
    """Log files stored under records_dir/logs/."""
    return get_analysis_records_dir() / "logs"


def get_timeline_uploads_dir() -> Path:
    """016-timeline-node-detail: 时间轴节点照片存储目录。"""
    return _backend_dir() / "static" / "uploads" / "timeline"


def ensure_directories() -> None:
    """Create records_dir, logs_dir, and timeline uploads dir if they don't exist."""
    records = get_analysis_records_dir()
    logs = get_logs_dir()
    records.mkdir(parents=True, exist_ok=True)
    logs.mkdir(parents=True, exist_ok=True)
    get_timeline_uploads_dir().mkdir(parents=True, exist_ok=True)
