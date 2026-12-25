# DocSy FastAPI backend container (optimized CPU-only PyTorch + pre-cached bge-small model)
FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    HF_HOME=/app/.cache/huggingface \
    DOCSY_PRELOAD_MODEL=1

WORKDIR /app

# Install CPU-only PyTorch first to avoid pulling multi-GB CUDA wheels on Railway
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu

COPY requirements-api.txt .
RUN pip install --no-cache-dir -r requirements-api.txt

# Pre-download bge-small-en-v1.5 so container cold starts are instant
RUN python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('BAAI/bge-small-en-v1.5')"

COPY src ./src
COPY api ./api
COPY data/samples ./data/samples

EXPOSE 8000
CMD ["sh", "-c", "uvicorn api.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
