from functools import lru_cache
from typing import Any

from app.core.config import settings


_OPENAI_COMPATIBLE_PROVIDERS = {"dashscope", "bailian", "aliyun_bailian", "openai_compatible"}
_LOCAL_PROVIDERS = {"sentence_transformers", "local"}


def embedding_identity(provider: str, model_name: str, dimensions: int | None = None) -> str:
    dimension_label = str(dimensions) if dimensions else "default"
    return f"{provider}:{model_name}:{dimension_label}"


class LocalEmbeddingService:
    def __init__(self, model_name: str) -> None:
        self.provider = "sentence_transformers"
        self.model_name = model_name
        self.dimensions: int | None = None
        self.model = self._load_model(model_name)
        self.identity = embedding_identity(self.provider, self.model_name, self.dimensions)

    @staticmethod
    def _load_model(model_name: str) -> Any:
        try:
            from sentence_transformers import SentenceTransformer
        except ImportError as exc:
            raise RuntimeError(
                "sentence-transformers is required for local embeddings. "
                "Install backend requirements before building the index."
            ) from exc
        return SentenceTransformer(model_name)

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        if not texts:
            return []
        vectors = self.model.encode(texts, normalize_embeddings=True).tolist()
        return vectors

    def embed_query(self, text: str) -> list[float]:
        vector = self.model.encode([text], normalize_embeddings=True).tolist()[0]
        return vector


class OpenAICompatibleEmbeddingService:
    def __init__(
        self,
        *,
        provider: str,
        model_name: str,
        api_key: str,
        base_url: str,
        dimensions: int | None,
        batch_size: int,
    ) -> None:
        if not api_key:
            raise RuntimeError("Embedding API key is not configured. Set EMBEDDING_API_KEY in .env.")
        if not base_url:
            raise RuntimeError("Embedding base URL is not configured. Set EMBEDDING_BASE_URL in .env.")
        try:
            from openai import OpenAI
        except ImportError as exc:
            raise RuntimeError(
                "The openai package is required for online embeddings. "
                "Install backend requirements before building the index."
            ) from exc

        self.provider = provider
        self.model_name = model_name
        self.dimensions = dimensions
        self.batch_size = max(1, batch_size)
        self.identity = embedding_identity(provider, model_name, dimensions)
        self.client = OpenAI(api_key=api_key, base_url=base_url, timeout=60.0)

    def _embed_batch(self, texts: list[str]) -> list[list[float]]:
        kwargs: dict[str, Any] = {
            "model": self.model_name,
            "input": texts,
            "encoding_format": "float",
        }
        if self.dimensions:
            kwargs["dimensions"] = self.dimensions
        response = self.client.embeddings.create(**kwargs)
        ordered = sorted(response.data, key=lambda item: item.index)
        if len(ordered) != len(texts):
            raise RuntimeError("Embedding provider returned an unexpected number of vectors.")
        return [list(item.embedding) for item in ordered]

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        if not texts:
            return []
        vectors: list[list[float]] = []
        for start in range(0, len(texts), self.batch_size):
            vectors.extend(self._embed_batch(texts[start : start + self.batch_size]))
        return vectors

    def embed_query(self, text: str) -> list[float]:
        return self.embed_documents([text])[0]


EmbeddingService = LocalEmbeddingService | OpenAICompatibleEmbeddingService


@lru_cache
def get_embedding_service() -> EmbeddingService:
    provider = settings.embedding_provider.strip().lower()
    if provider in _LOCAL_PROVIDERS:
        return LocalEmbeddingService(settings.embedding_model)
    if provider in _OPENAI_COMPATIBLE_PROVIDERS:
        return OpenAICompatibleEmbeddingService(
            provider=provider,
            model_name=settings.embedding_model,
            api_key=settings.embedding_api_key,
            base_url=settings.embedding_base_url,
            dimensions=settings.embedding_dimensions,
            batch_size=settings.embedding_batch_size,
        )
    raise ValueError(
        "Unsupported embedding provider: "
        f"{settings.embedding_provider}. Use sentence_transformers or dashscope."
    )
