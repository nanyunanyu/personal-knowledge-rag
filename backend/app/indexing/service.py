import hashlib
import shutil
from pathlib import Path
from typing import Any

from fastapi import HTTPException, UploadFile

from app.core.config import settings
from app.core.paths import assets_dir, chroma_dir, manifest_path, relative_to_project, uploads_dir
from app.indexing.chunker import split_text
from app.indexing.manifest import IndexManifest
from app.indexing.parsers import parse_document
from app.models.documents import DocumentRecord, IndexBuildResponse, IndexStatusResponse
from app.rag.embeddings import get_embedding_service
from app.rag.vector_store import get_vector_store

SUPPORTED_SUFFIXES = {".pdf", ".md", ".markdown", ".txt"}


def hash_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as file:
        for block in iter(lambda: file.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def hash_text(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def document_id_for(source_path: str) -> str:
    return hashlib.sha1(source_path.encode("utf-8")).hexdigest()


def discover_documents() -> list[Path]:
    roots = [assets_dir(), uploads_dir()]
    paths: list[Path] = []
    for root in roots:
        if not root.exists():
            continue
        for path in root.rglob("*"):
            if path.is_file() and path.suffix.lower() in SUPPORTED_SUFFIXES:
                paths.append(path)
    return sorted(paths)


def list_documents() -> list[DocumentRecord]:
    manifest = IndexManifest(manifest_path())
    records: list[DocumentRecord] = []
    for path in discover_documents():
        rel_path = relative_to_project(path)
        entry = manifest.get(rel_path) or {}
        stat = path.stat()
        records.append(
            DocumentRecord(
                document_id=document_id_for(rel_path),
                source_path=rel_path,
                source_name=path.name,
                source_type=path.suffix.lower().lstrip("."),
                size_bytes=stat.st_size,
                modified_at=stat.st_mtime,
                indexed=bool(entry and not entry.get("error")),
                chunk_count=int(entry.get("chunk_count", 0)),
                error=entry.get("error"),
            )
        )
    return records


async def save_upload(file: UploadFile) -> DocumentRecord:
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in SUPPORTED_SUFFIXES:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {suffix or 'unknown'}")

    target_dir = uploads_dir()
    target_dir.mkdir(parents=True, exist_ok=True)
    target = target_dir / Path(file.filename or "uploaded-file").name
    with target.open("wb") as output:
        shutil.copyfileobj(file.file, output)

    rel_path = relative_to_project(target)
    matching = [record for record in list_documents() if record.source_path == rel_path]
    if not matching:
        raise HTTPException(status_code=500, detail="Uploaded file could not be discovered")
    return matching[0]


def delete_document(document_id: str) -> None:
    manifest = IndexManifest(manifest_path())
    vector_store = get_vector_store()

    for path in discover_documents():
        rel_path = relative_to_project(path)
        if document_id_for(rel_path) != document_id:
            continue

        entry = manifest.get(rel_path)
        if entry:
            vector_store.delete_ids(entry.get("chunk_ids", []))
            manifest.remove(rel_path)
            manifest.save()

        # 只允许删除 uploads 中的用户上传文件；assets 是种子知识库，不由 API 物理删除。
        if uploads_dir() in path.parents:
            path.unlink(missing_ok=True)
        return

    raise HTTPException(status_code=404, detail="Document not found")


def get_index_status() -> IndexStatusResponse:
    manifest = IndexManifest(manifest_path())
    documents = manifest.documents
    errors = [f"{path}: {entry.get('error')}" for path, entry in documents.items() if entry.get("error")]
    total_chunks = sum(int(entry.get("chunk_count", 0)) for entry in documents.values())
    return IndexStatusResponse(
        indexed_documents=sum(1 for entry in documents.values() if not entry.get("error")),
        total_chunks=total_chunks,
        vector_store_ready=get_vector_store().count() > 0,
        manifest_path=relative_to_project(manifest_path()),
        chroma_path=relative_to_project(chroma_dir()),
        errors=errors,
    )


def build_index(force_rebuild: bool = False) -> IndexBuildResponse:
    manifest = IndexManifest(manifest_path())
    vector_store = get_vector_store()
    embedding_service = get_embedding_service()
    active_embedding_identity = embedding_service.identity

    def embedding_config_matches(entry: dict[str, Any]) -> bool:
        if entry.get("embedding_identity") == active_embedding_identity:
            return True
        return (
            entry.get("embedding_identity") is None
            and embedding_service.provider == "sentence_transformers"
            and entry.get("embedding_model") == settings.embedding_model
        )

    needs_model_reset = any(
        not embedding_config_matches(entry) for entry in manifest.documents.values()
    )
    if force_rebuild or needs_model_reset:
        vector_store.reset()
        manifest.data = {"version": 1, "documents": {}}

    scanned_paths = discover_documents()
    seen_sources = {relative_to_project(path) for path in scanned_paths}
    indexed_now = 0
    skipped = 0
    deleted = 0

    for source_path, entry in list(manifest.documents.items()):
        if source_path not in seen_sources:
            vector_store.delete_ids(entry.get("chunk_ids", []))
            manifest.remove(source_path)
            deleted += 1

    for path in scanned_paths:
        rel_path = relative_to_project(path)
        file_hash = hash_file(path)
        previous = manifest.get(rel_path)
        if (
            previous
            and not previous.get("error")
            and previous.get("file_hash") == file_hash
            and embedding_config_matches(previous)
        ):
            skipped += 1
            continue

        old_ids = previous.get("chunk_ids", []) if previous else []
        try:
            parsed = parse_document(path)
            chunk_rows: list[dict[str, Any]] = []
            global_chunk_index = 0
            doc_id = document_id_for(rel_path)

            for section in parsed.sections:
                for chunk in split_text(
                    section.text,
                    chunk_size=settings.chunk_size,
                    chunk_overlap=settings.chunk_overlap,
                    heading=section.heading,
                    page=section.page,
                ):
                    content_hash = hash_text(chunk.text)[:16]
                    chunk_id = f"{doc_id}:{global_chunk_index}:{content_hash}"
                    metadata = {
                        "doc_id": doc_id,
                        "source_path": rel_path,
                        "source_name": path.name,
                        "source_type": parsed.source_type,
                        "page": chunk.page or 0,
                        "heading": chunk.heading or "",
                        "chunk_index": global_chunk_index,
                        "file_hash": file_hash,
                        "content_hash": content_hash,
                        "embedding_model": settings.embedding_model,
                        "embedding_provider": embedding_service.provider,
                        "embedding_identity": active_embedding_identity,
                        "embedding_dimensions": embedding_service.dimensions or 0,
                    }
                    chunk_rows.append({"id": chunk_id, "text": chunk.text, "metadata": metadata})
                    global_chunk_index += 1

            if not chunk_rows:
                raise ValueError("No text could be extracted from this file")

            embeddings = embedding_service.embed_documents([row["text"] for row in chunk_rows])
            vector_store.delete_ids(old_ids)
            vector_store.add_chunks(
                ids=[row["id"] for row in chunk_rows],
                texts=[row["text"] for row in chunk_rows],
                embeddings=embeddings,
                metadatas=[row["metadata"] for row in chunk_rows],
            )
            manifest.set(
                rel_path,
                {
                    "file_hash": file_hash,
                    "source_type": parsed.source_type,
                    "chunk_ids": [row["id"] for row in chunk_rows],
                    "chunk_count": len(chunk_rows),
                    "embedding_model": settings.embedding_model,
                    "embedding_provider": embedding_service.provider,
                    "embedding_identity": active_embedding_identity,
                    "embedding_dimensions": embedding_service.dimensions or 0,
                    "chunk_size": settings.chunk_size,
                    "chunk_overlap": settings.chunk_overlap,
                    "error": None,
                },
            )
            indexed_now += 1
        except Exception as exc:  # noqa: BLE001 - errors are surfaced per file in the manifest.
            manifest.set(
                rel_path,
                {
                    "file_hash": file_hash,
                    "source_type": path.suffix.lower().lstrip("."),
                    "chunk_ids": old_ids,
                    "chunk_count": len(old_ids),
                    "embedding_model": settings.embedding_model,
                    "embedding_provider": embedding_service.provider,
                    "embedding_identity": active_embedding_identity,
                    "embedding_dimensions": embedding_service.dimensions or 0,
                    "error": str(exc),
                },
            )

    manifest.save()
    status = get_index_status()
    return IndexBuildResponse(
        **status.model_dump(),
        scanned_documents=len(scanned_paths),
        indexed_now=indexed_now,
        skipped_unchanged=skipped,
        deleted_documents=deleted,
    )
