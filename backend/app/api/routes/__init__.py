from app.api.routes.auth import router as auth_router
from app.api.routes.chat import router as chat_router
from app.api.routes.documents import router as documents_router
from app.api.routes.health import router as health_router
from app.api.routes.index import router as index_router
from app.api.routes.retrieval import router as retrieval_router
from app.api.routes.runtime_config import router as runtime_config_router

__all__ = [
    "auth_router",
    "chat_router",
    "documents_router",
    "health_router",
    "index_router",
    "retrieval_router",
    "runtime_config_router",
]
