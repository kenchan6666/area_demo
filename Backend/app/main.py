"""Floor Plan Area Analyzer - FastAPI entry point - Constitution v2.1."""
import os
import sys

# Load .env before any config (python-dotenv from uvicorn[standard])
try:
    from dotenv import load_dotenv
    _env_path = os.path.join(os.path.dirname(__file__), "..", ".env")
    load_dotenv(_env_path)
except ImportError:
    pass

# PaddlePaddle: disable OneDNN to avoid fused_conv2d error on some Windows CPUs
# Must be set before any paddle import
os.environ.setdefault("FLAGS_use_mkldnn", "0")
os.environ.setdefault("FLAGS_use_onednn", "0")

# PaddleOCR: avoid path encoding issues (e.g. Chinese in username)
# Use ASCII-only path (drive root) for model cache
if "PADDLEOCR_HOME" not in os.environ:
    _drive = os.environ.get("SystemDrive", "C:")
    _ocr_home = os.path.join(_drive, ".paddleocr")
    os.makedirs(_ocr_home, exist_ok=True)
    os.environ["PADDLEOCR_HOME"] = _ocr_home

from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles


def _setup_console_logging() -> None:
    """配置 console 輸出，讓整個 pipeline 的 logs 都顯示在終端。"""
    log_level = os.environ.get("LOG_LEVEL", "INFO").strip().upper()
    level = getattr(logging, log_level, logging.INFO)
    fmt = "[%(asctime)s] %(levelname)-8s %(name)s: %(message)s"
    datefmt = "%Y-%m-%d %H:%M:%S"
    handler = logging.StreamHandler(sys.stdout)
    handler.setLevel(level)
    handler.setFormatter(logging.Formatter(fmt, datefmt=datefmt))
    # 讓 app 及其子模塊的 logger 輸出到 console
    app_logger = logging.getLogger("app")
    app_logger.setLevel(level)
    app_logger.addHandler(handler)
    app_logger.propagate = False  # 避免重複輸出
    # uvicorn 的 access log 仍由 uvicorn 處理


from fastapi.middleware.cors import CORSMiddleware

from app.core.config import ensure_directories, get_cors_origins, get_timeline_uploads_dir
from app.routers import analyze, analysis, auth, budget, export, models, profile_center, progress, records, timeline_nodes
from app.routers.profile_center import init_profile_center_db
from app.services.analysis import cleanup_expired
from app.services.validators import ValidationError

_setup_console_logging()
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup: ensure dirs, cleanup expired records. Shutdown: no-op."""
    ensure_directories()
    init_profile_center_db()
    removed = cleanup_expired(max_days=30)
    if removed > 0:
        logger.info("analysis_store: cleaned up %d expired records", removed)
    yield


app = FastAPI(title="Floor Plan Area Analyzer", version="0.1.0", lifespan=lifespan)

# CORS - configurable via CORS_ORIGINS env (T038)
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(ValidationError)
async def validation_exception_handler(_, exc: ValidationError):
    """Return 400 with detail on validation failure."""
    from fastapi.responses import JSONResponse
    return JSONResponse(status_code=400, content={"detail": str(exc)})


app.include_router(analyze.router)
app.include_router(analysis.router)
app.include_router(export.router)
app.include_router(models.router)
app.include_router(budget.router)
app.include_router(progress.router)
app.include_router(profile_center.router)
app.include_router(auth.router)
app.include_router(records.router)
app.include_router(timeline_nodes.router)

_static_dir = get_timeline_uploads_dir().parent.parent
_static_dir.mkdir(parents=True, exist_ok=True)
app.mount("/static", StaticFiles(directory=str(_static_dir)), name="static")


@app.get("/health")
def health():
    """Health check endpoint."""
    return {"status": "ok"}
