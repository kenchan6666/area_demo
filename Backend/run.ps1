# Run backend with PaddleOCR: ASCII path + disable OneDNN (fixes CPU inference error)
$env:PADDLE_OCR_BASE_DIR = "C:\.paddleocr"
$env:PADDLEOCR_HOME = "C:\.paddleocr"
$env:FLAGS_use_mkldnn = "0"
$env:FLAGS_use_onednn = "0"
if (-not (Test-Path $env:PADDLEOCR_HOME)) { New-Item -ItemType Directory -Path $env:PADDLEOCR_HOME -Force | Out-Null }
poetry run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000 --reload-dir app --reload-dir tests --reload-exclude "_bundle_output/*" --reload-exclude "sam2_finetune/*" --reload-exclude "data/*" --reload-exclude ".venv/*"
