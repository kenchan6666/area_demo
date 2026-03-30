# Backend - Floor Plan Area Analyzer
FROM python:3.12-slim

WORKDIR /app

# Install Poetry
RUN pip install poetry --no-cache-dir

# Copy dependency files
COPY pyproject.toml poetry.lock* ./

# Install dependencies (no dev)
RUN poetry config virtualenvs.create false \
    && poetry install --no-dev --no-interaction --no-ansi

# Copy application
COPY app ./app
COPY README.md ./

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
