"""Persist and retrieve analysis results - 002-drawing-analysis-log."""
from __future__ import annotations

import json
import logging
from datetime import datetime, timedelta, timezone
from typing import Any

from app.core.config import ensure_directories, get_analysis_records_dir

logger = logging.getLogger(__name__)


def save(analysis_id: str, result_dict: dict[str, Any]) -> None:
    """Save analysis result to {records_dir}/{analysis_id}.json. FR-007: log on failure, do not raise."""
    try:
        ensure_directories()
        records_dir = get_analysis_records_dir()
        path = records_dir / f"{analysis_id}.json"
        with open(path, "w", encoding="utf-8") as f:
            json.dump(result_dict, f, ensure_ascii=False, indent=2)
        logger.info("analysis_store: saved %s", path)
    except OSError as e:
        logger.error("analysis_store: failed to save %s: %s", analysis_id, e)


def get_by_id(analysis_id: str) -> dict[str, Any] | None:
    """Load analysis result by id. Returns None if not found or expired."""
    try:
        records_dir = get_analysis_records_dir()
        path = records_dir / f"{analysis_id}.json"
        if not path.is_file():
            return None
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, json.JSONDecodeError) as e:
        logger.warning("analysis_store: failed to load %s: %s", analysis_id, e)
        return None


def cleanup_expired(max_days: int = 30) -> int:
    """Remove records older than max_days. Returns number of files removed."""
    try:
        ensure_directories()
        records_dir = get_analysis_records_dir()
        logs_dir = records_dir / "logs"
        cutoff = datetime.now(timezone.utc) - timedelta(days=max_days)
        removed = 0
        for base_dir in (records_dir, logs_dir):
            if not base_dir.exists():
                continue
            for p in base_dir.iterdir():
                if p.suffix == ".json" and p.is_file():
                    mtime = datetime.fromtimestamp(p.stat().st_mtime, tz=timezone.utc)
                    if mtime < cutoff:
                        try:
                            p.unlink()
                            removed += 1
                        except OSError as e:
                            logger.warning("analysis_store: failed to remove %s: %s", p, e)
        return removed
    except OSError as e:
        logger.error("analysis_store: cleanup failed: %s", e)
        return 0

