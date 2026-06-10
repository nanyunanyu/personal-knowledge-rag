"""一次性索引构建脚本：逐文件解析、分批 embedding、实时进度打印。

复用项目现有的解析、分块、向量库和 manifest 逻辑，只是把 embedding
改成分批进行并打印进度，便于观察推进、确认未卡死。
"""
import sys
import time
from typing import Any

from app.core.config import settings
from app.core.paths import manifest_path, relative_to_project
from app.indexing.chunker import split_text
from app.indexing.manifest import IndexManifest
from app.indexing.parsers import parse_document
from app.indexing.service import (
    discover_documents,
    document_id_for,
    hash_file,
    hash_text,
)
from app.rag.embeddings import get_embedding_service
from app.rag.vector_store import get_vector_store

BATCH = 64


def log(msg: str) -> None:
    print(msg, flush=True)


def main() -> int:
    t0 = time.time()
    manifest = IndexManifest(manifest_path())
    vector_store = get_vector_store()

    log("加载 embedding 模型...")
    embedding_service = get_embedding_service()
    try:
        device = str(next(embedding_service.model.parameters()).device)
    except Exception:  # noqa: BLE001
        device = "remote" if embedding_service.provider != "sentence_transformers" else "unknown"
    log(
        f"模型就绪: {embedding_service.identity}  device={device}  "
        f"({time.time() - t0:.1f}s)"
    )

    active_embedding_identity = embedding_service.identity
    vector_store.reset()
    manifest.data = {"version": 1, "documents": {}}

    paths = discover_documents()
    log(f"发现 {len(paths)} 个待索引文件\n")

    total_chunks = 0
    for fi, path in enumerate(paths, start=1):
        rel_path = relative_to_project(path)
        f_t0 = time.time()
        log(f"[{fi}/{len(paths)}] 解析 {path.name} ...")
        try:
            file_hash = hash_file(path)
            parsed = parse_document(path)
            doc_id = document_id_for(rel_path)

            rows: list[dict[str, Any]] = []
            idx = 0
            for section in parsed.sections:
                for chunk in split_text(
                    section.text,
                    chunk_size=settings.chunk_size,
                    chunk_overlap=settings.chunk_overlap,
                    heading=section.heading,
                    page=section.page,
                ):
                    content_hash = hash_text(chunk.text)[:16]
                    rows.append(
                        {
                            "id": f"{doc_id}:{idx}:{content_hash}",
                            "text": chunk.text,
                            "metadata": {
                                "doc_id": doc_id,
                                "source_path": rel_path,
                                "source_name": path.name,
                                "source_type": parsed.source_type,
                                "page": chunk.page or 0,
                                "heading": chunk.heading or "",
                                "chunk_index": idx,
                                "file_hash": file_hash,
                                "content_hash": content_hash,
                                "embedding_model": settings.embedding_model,
                                "embedding_provider": embedding_service.provider,
                                "embedding_identity": active_embedding_identity,
                                "embedding_dimensions": embedding_service.dimensions or 0,
                            },
                        }
                    )
                    idx += 1

            if not rows:
                raise ValueError("No text could be extracted from this file")

            n = len(rows)
            log(f"    {n} 个 chunk，分 {((n + BATCH - 1) // BATCH)} 批 embedding")
            for start in range(0, n, BATCH):
                batch = rows[start : start + BATCH]
                vecs = embedding_service.embed_documents([r["text"] for r in batch])
                vector_store.add_chunks(
                    ids=[r["id"] for r in batch],
                    texts=[r["text"] for r in batch],
                    embeddings=vecs,
                    metadatas=[r["metadata"] for r in batch],
                )
                done = min(start + BATCH, n)
                log(f"      {done}/{n}  ({time.time() - f_t0:.0f}s)")

            manifest.set(
                rel_path,
                {
                    "file_hash": file_hash,
                    "source_type": parsed.source_type,
                    "chunk_ids": [r["id"] for r in rows],
                    "chunk_count": n,
                    "embedding_model": settings.embedding_model,
                    "embedding_provider": embedding_service.provider,
                    "embedding_identity": active_embedding_identity,
                    "embedding_dimensions": embedding_service.dimensions or 0,
                    "chunk_size": settings.chunk_size,
                    "chunk_overlap": settings.chunk_overlap,
                    "error": None,
                },
            )
            manifest.save()  # 每个文件完成即落盘，可断点续跑
            total_chunks += n
            log(f"    完成 {path.name}: {n} chunk  ({time.time() - f_t0:.0f}s)\n")
        except Exception as exc:  # noqa: BLE001
            log(f"    失败 {path.name}: {exc}\n")
            manifest.set(
                rel_path,
                {
                    "file_hash": hash_file(path),
                    "source_type": path.suffix.lower().lstrip("."),
                    "chunk_ids": [],
                    "chunk_count": 0,
                    "embedding_model": settings.embedding_model,
                    "embedding_provider": embedding_service.provider,
                    "embedding_identity": active_embedding_identity,
                    "embedding_dimensions": embedding_service.dimensions or 0,
                    "error": str(exc),
                },
            )
            manifest.save()

    log(f"=== 全部完成 ===")
    log(f"向量库记录数: {vector_store.count()}")
    log(f"manifest 文件: {relative_to_project(manifest_path())}")
    log(f"总 chunk: {total_chunks}  耗时 {time.time() - t0:.0f}s")

    # Chroma 的 HNSW 索引只在查询(或正常关闭)时才把内存索引 flush 到磁盘段文件。
    # 构建若只 add 不 query，进程退出后 HNSW 段缺失，重新打开会报 "Cannot open header file"。
    # 这里用模型维度做一次 dummy query，强制 HNSW 落盘。
    try:
        dim = len(embedding_service.embed_query("warmup"))
        vector_store.query(query_embedding=[0.0] * dim, top_k=1)
        log("HNSW 索引已 flush 到磁盘")
    except Exception as exc:  # noqa: BLE001
        log(f"HNSW flush 触发查询失败: {exc}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
