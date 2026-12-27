# syntax=docker/dockerfile:1

FROM python:3.12-slim AS build
COPY --from=ghcr.io/astral-sh/uv:0.14.0 /uv /bin/uv
WORKDIR /service
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never
# Copied first, so that packages are installed again only when they change.
COPY pyproject.toml uv.lock ./
RUN --mount=type=cache,target=/root/.cache/uv uv sync --locked --no-dev

FROM python:3.12-slim
WORKDIR /service
ENV PATH=/service/.venv/bin:$PATH PYTHONUNBUFFERED=1 PORT=8000
COPY --from=build /service/.venv .venv
COPY app app
# Not root, and it cannot change its own files.
RUN useradd --system --no-create-home service
USER service
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --start-interval=1s --retries=3 \
  CMD ["python", "-c", "import os, urllib.request; urllib.request.urlopen(f'http://127.0.0.1:{os.environ[\"PORT\"]}/health', timeout=3)"]
# A report may take minutes, so running work is finished before a restart.
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port $PORT --no-server-header --no-access-log --timeout-graceful-shutdown 280"]
