# 个人知识库 RAG

简体中文 | [English](./README.en.md)

一个本地运行的 RAG 工作台：索引你的个人文档、调试检索过程，并基于证据进行带引用的问答。默认本地优先；如果配置在线 embedding 或 LLM，相关请求会发送到对应服务商。

## 功能特性

- **文档管理**：上传、扫描、索引并检查本地知识语料（支持 PDF 等格式）。
- **检索调试**：在调整提示词和答案生成前，直接查看向量索引返回的证据片段与相似度。
- **带引用问答**：围绕已索引的知识库提问，回答附带来源引用。
- **评估**：追踪检索质量与基于证据回答的回归变化（规划中）。
- **本地优先，可选在线向量化**：基于 ChromaDB 持久化向量存储；默认使用本地 embedding，也可切到百炼等 OpenAI 兼容 embedding 服务。

## 技术栈

- **后端**：FastAPI、ChromaDB、sentence-transformers / OpenAI-compatible embedding、PyMuPDF、OpenAI SDK
- **前端**：React 18、Vite、TypeScript、TanStack Query、Zustand
- **LLM**：兼容 OpenAI 接口的任意服务（通过 `.env` 配置）

## 项目结构

```text
backend/   FastAPI 接口、索引、检索、问答与评估服务
frontend/  React/Vite 工作台界面
data/      本地上传文件、ChromaDB 持久化数据、评估结果
assets/    待索引的源知识文件
docs/      项目文档
```

## 快速开始

### 后端

```bash
cd backend
python -m venv .venv
source .venv/Scripts/activate   # Windows
# source .venv/bin/activate     # macOS / Linux
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

健康检查：

```bash
curl http://127.0.0.1:8000/api/health
```

### 前端

```bash
cd frontend
npm install
npm run dev
```

Vite 开发服务器默认运行在 `http://127.0.0.1:5173`。

## 配置

复制 `.env.example` 为 `.env`，根据需要修改本地配置：

```env
# 应用
APP_HOST=127.0.0.1
APP_PORT=8000
FRONTEND_DEV_ORIGIN=http://127.0.0.1:5173

# Embedding 模型
# 本地：sentence_transformers + BAAI/bge-large-zh-v1.5
# 百炼：dashscope + text-embedding-v3
EMBEDDING_PROVIDER=sentence_transformers
EMBEDDING_MODEL=BAAI/bge-large-zh-v1.5
EMBEDDING_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
EMBEDDING_API_KEY=your-dashscope-api-key
# EMBEDDING_DIMENSIONS=1024
EMBEDDING_BATCH_SIZE=10
EMBEDDING_FALLBACK_MODEL=BAAI/bge-base-zh-v1.5

# LLM（兼容 OpenAI 接口）
MODEL=gpt-4o
BASE_URL=https://api.example.com/v1
API_KEY=your-llm-api-key

# 检索与分块
CHUNK_SIZE=800
CHUNK_OVERLAP=100
RETRIEVER_K=5
RERANK_ENABLED=false
```

后端通过 `dotenv.load_dotenv()` 加载 `.env`，并由 `pydantic-settings` 读取配置。

> 注意：不要把真实的 `API_KEY` 或 `EMBEDDING_API_KEY` 提交到版本库。`.env` 已被 `.gitignore` 忽略。切换 `EMBEDDING_PROVIDER`、`EMBEDDING_MODEL` 或 `EMBEDDING_DIMENSIONS` 后，需要重建索引。

## 接口概览

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/health` | 健康检查 |
| GET | `/api/documents` | 列出已上传文档 |
| POST | `/api/documents/upload` | 上传文档 |
| DELETE | `/api/documents/{document_id}` | 删除文档 |
| GET | `/api/index/status` | 查看索引状态 |
| POST | `/api/index/build` | 构建索引 |
| POST | `/api/index/reset` | 重置索引 |
| POST | `/api/retrieval/search` | 检索调试搜索 |

## MVP 路线

当前可用的核心链路：

```text
文档 -> 构建索引 -> 检索调试 -> 带引用问答
```

评估、流式问答、重排序（rerank）和更丰富的设置项作为后续里程碑规划中。
