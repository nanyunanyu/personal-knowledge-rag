from typing import Any

from app.models.documents import RetrievedChunk, RetrievalRequest, RetrievalResponse
from app.rag.embeddings import get_embedding_service
from app.rag.vector_store import get_vector_store


def search(request: RetrievalRequest) -> RetrievalResponse:
    embedding_service = get_embedding_service()
    vector_store = get_vector_store()
    where: dict[str, Any] | None = None
    if request.source_type:
        where = {"source_type": request.source_type}

    result = vector_store.query(
        query_embedding=embedding_service.embed_query(request.query),
        top_k=request.top_k,
        where=where,
    )

    ids = result.get("ids", [[]])[0]
    documents = result.get("documents", [[]])[0]
    metadatas = result.get("metadatas", [[]])[0]
    distances = result.get("distances", [[]])[0]

    items: list[RetrievedChunk] = []
    for chunk_id, text, metadata, distance in zip(ids, documents, metadatas, distances):
        metadata = metadata or {}
        page_value = metadata.get("page")
        page = int(page_value) if page_value else None
        heading = metadata.get("heading") or None
        items.append(
            RetrievedChunk(
                chunk_id=str(chunk_id),
                text=str(text),
                score=float(1 - distance) if distance is not None else None,
                source_name=str(metadata.get("source_name", "")),
                source_path=str(metadata.get("source_path", "")),
                source_type=str(metadata.get("source_type", "")),
                page=page,
                heading=heading,
                chunk_index=int(metadata.get("chunk_index", 0)),
            )
        )

    return RetrievalResponse(query=request.query, items=items)
