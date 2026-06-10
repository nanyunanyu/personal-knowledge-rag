from typing import Any

from app.core.paths import chroma_dir

_COLLECTION_NAME = "personal_kb"


class ChromaVectorStore:
    def __init__(self) -> None:
        self.persist_dir = chroma_dir()
        self.persist_dir.mkdir(parents=True, exist_ok=True)
        self.client = self._create_client()
        self.collection = self.client.get_or_create_collection(_COLLECTION_NAME)

    def _create_client(self) -> Any:
        try:
            import chromadb
        except ImportError as exc:
            raise RuntimeError(
                "chromadb is required for vector storage. Install backend requirements before indexing."
            ) from exc
        return chromadb.PersistentClient(path=str(self.persist_dir))

    def add_chunks(
        self,
        *,
        ids: list[str],
        texts: list[str],
        embeddings: list[list[float]],
        metadatas: list[dict[str, Any]],
    ) -> None:
        if not ids:
            return
        self.collection.upsert(
            ids=ids,
            documents=texts,
            embeddings=embeddings,
            metadatas=metadatas,
        )

    def delete_ids(self, ids: list[str]) -> None:
        if ids:
            self.collection.delete(ids=ids)

    def query(
        self,
        *,
        query_embedding: list[float],
        top_k: int,
        where: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        return self.collection.query(
            query_embeddings=[query_embedding],
            n_results=top_k,
            where=where,
            include=["documents", "metadatas", "distances"],
        )

    def reset(self) -> None:
        try:
            self.client.delete_collection(_COLLECTION_NAME)
        except Exception as exc:  # noqa: BLE001 - Chroma raises provider-specific not-found errors.
            message = str(exc).lower()
            if "not found" not in message and "does not exist" not in message:
                raise
        self.collection = self.client.get_or_create_collection(_COLLECTION_NAME)

    def count(self) -> int:
        return self.collection.count()


def get_vector_store() -> ChromaVectorStore:
    return ChromaVectorStore()
