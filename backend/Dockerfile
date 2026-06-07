# ═══════════════════════════════════════════════════════════
# Stage 1: Builder — install dependencies with full build tools
# ═══════════════════════════════════════════════════════════
FROM python:3.12-slim AS builder

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    pkg-config \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir --prefix=/install -r requirements.txt

# ═══════════════════════════════════════════════════════════
# Stage 2: Runtime — lean image, no build tools
# ═══════════════════════════════════════════════════════════
FROM python:3.12-slim

WORKDIR /app

# Copy installed packages from builder
COPY --from=builder /install /usr/local

# Copy application source
COPY . .

# Collect static files (non-fatal if DB not available at build time)
RUN python manage.py collectstatic --noinput 2>/dev/null || true

EXPOSE ${PORT:-8000}
# Note: no CMD — Railway uses startCommand from railway.json
