from fastapi import APIRouter, Depends

from app.core.auth import require_admin
from app.indexing.service import build_index, get_index_status
from app.models.documents import IndexBuildResponse, IndexStatusResponse

router = APIRouter(prefix="/index", tags=["index"])


@router.get("/status", response_model=IndexStatusResponse)
def read_index_status() -> IndexStatusResponse:
    return get_index_status()


@router.post("/build", response_model=IndexBuildResponse)
def build_incremental_index(_admin: str = Depends(require_admin)) -> IndexBuildResponse:
    return build_index(force_rebuild=False)


@router.post("/reset", response_model=IndexBuildResponse)
def rebuild_index(_admin: str = Depends(require_admin)) -> IndexBuildResponse:
    return build_index(force_rebuild=True)
