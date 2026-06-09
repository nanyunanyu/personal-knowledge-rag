# Personal Knowledge RAG

[简体中文](./README.md) | English

A local-first RAG workbench for indexing your personal documents, debugging retrieval, and asking grounded questions with citations. All data stays on your machine.

## Features

- **Document management**: Upload, scan, index, and inspect the local knowledge corpus (PDF and more).
- **Retrieval debugging**: Inspect the evidence chunks and similarity scores returned by the vector index before tuning prompts or answer generation.
- **Grounded chat**: Ask questions against your indexed knowledge base, with answers backed by source citations.
- **Evaluation**: Track retrieval quality and grounded-answer regressions (planned).
- **Local-first**: Persistent vector store via ChromaDB with local embedding models — data never leaves your machine.

## Tech Stack

- **Backend**: FastAPI, ChromaDB, sentence-transformers (BGE Chinese embeddings), PyMuPDF
- **Frontend**: React 18, Vite, TypeScript, TanStack Query, Zustand
- **LLM**: Any OpenAI-compatible endpoint (configured via `.env`)

## Project Layout

```text
backend/   FastAPI API, indexing, retrieval, chat, and evaluation services
frontend/  React/Vite workbench UI
data/      Local uploads, ChromaDB persistence, and evaluation runs
assets/    Source knowledge files to index
docs/      Project documentation
```

## Getting Started

### Backend

```bash
cd backend
python -m venv .venv
source .venv/Scripts/activate   # Windows
# source .venv/bin/activate     # macOS / Linux
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Health check:

```bash
curl http://127.0.0.1:8000/api/health
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server defaults to `http://127.0.0.1:5173`.

## Configuration

Copy `.env.example` to `.env` and adjust for your local setup:

```env
# App
APP_HOST=127.0.0.1
APP_PORT=8000
FRONTEND_DEV_ORIGIN=http://127.0.0.1:5173

# Embedding model (local sentence-transformers)
EMBEDDING_MODEL=BAAI/bge-large-zh-v1.5
EMBEDDING_FALLBACK_MODEL=BAAI/bge-base-zh-v1.5

# LLM (OpenAI-compatible)
MODEL=gpt-4o
BASE_URL=https://api.example.com/v1
API_KEY=your-api-key

# Retrieval & chunking
CHUNK_SIZE=800
CHUNK_OVERLAP=100
RETRIEVER_K=5
RERANK_ENABLED=false
```

The backend loads `.env` via `dotenv.load_dotenv()` and reads values through `pydantic-settings`.

> Note: never commit a real `API_KEY`. `.env` is already in `.gitignore`.

## API Overview

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| GET | `/api/documents` | List uploaded documents |
| POST | `/api/documents/upload` | Upload a document |
| DELETE | `/api/documents/{document_id}` | Delete a document |
| GET | `/api/index/status` | Inspect index status |
| POST | `/api/index/build` | Build the index |
| POST | `/api/index/reset` | Reset the index |
| POST | `/api/retrieval/search` | Retrieval debug search |

## MVP Scope

The first usable slice is:

```text
Documents -> Build Index -> Retrieval Debug -> Chat with Citations
```

Evaluation, streaming chat, reranking, and richer settings are planned as follow-up milestones.
