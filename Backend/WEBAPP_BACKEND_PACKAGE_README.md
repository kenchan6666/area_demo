# WebApp Backend Package README

这是给 WebApp 集成用的后端交付说明。

## Included in zip

- `app/`：后端核心代码（routers/services/schemas）
- `pyproject.toml`、`poetry.lock`
- `requirements.txt`
- `AGENT_ROUTER_GUIDE.md`
- `FRONTEND_INTEGRATION.md`
- `WEBAPP_BACKEND_PACKAGE_README.md`

## Quick Start (Poetry)

```bash
poetry install
poetry run uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

## Quick Start (pip)

```bash
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

## Recommended env

- `LOG_LEVEL=INFO`
- `USE_PRODUCTION_SEGMENTATION_REFACTOR=true`

## Health Check

- `GET /health` should return:

```json
{"status":"ok"}
```

