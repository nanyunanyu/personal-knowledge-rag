from fastapi import APIRouter

from app.models.documents import RetrievalRequest, RetrievalResponse
from app.rag.retrieval import search

router = APIRouter(prefix="/retrieval", tags=["retrieval"])


@router.post("/search", response_model=RetrievalResponse)
def search_retrieval(request: RetrievalRequest) -> RetrievalResponse:
    return search(request)
