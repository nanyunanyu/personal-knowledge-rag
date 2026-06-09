from app.api.routes.documents import router as documents_router
from app.api.routes.health import router as health_router
from app.api.routes.index import router as index_router
from app.api.routes.retrieval import router as retrieval_router

__all__ = ["documents_router", "health_router", "index_router", "retrieval_router"]
