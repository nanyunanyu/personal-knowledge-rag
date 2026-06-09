FROM python:3.12-slim

# System deps occasionally needed by torch / pymupdf wheels
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

# Project root inside the image. config.py resolves the project root as
# parents[3] of backend/app/core/config.py, i.e. /app, and the data dir is
# relative to it. Keep this layout so .env and ./data resolve correctly.
WORKDIR /app/backend

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1 \
    # Persist downloaded embedding models on a mounted volume
    HF_HOME=/app/.cache/huggingface

COPY backend/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/ ./

EXPOSE 8000

# Bind 0.0.0.0 so the container is reachable; .env default APP_HOST is 127.0.0.1.
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
