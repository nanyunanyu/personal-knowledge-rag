from fastapi import APIRouter

from app.core.config import settings
from app.models.documents import RuntimeConfigResponse

router = APIRouter(prefix="/runtime-config", tags=["runtime-config"])


@router.get("", response_model=RuntimeConfigResponse)
def read_runtime_config() -> RuntimeConfigResponse:
    return RuntimeConfigResponse(
        embedding_provider=settings.embedding_provider,
        embedding_model=settings.embedding_model,
        embedding_dimensions=settings.embedding_dimensions,
        retriever_k=settings.retriever_k,
        chunk_size=settings.chunk_size,
        chunk_overlap=settings.chunk_overlap,
    )
