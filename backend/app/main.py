from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import (
    auth_router,
    chat_router,
    documents_router,
    health_router,
    index_router,
    retrieval_router,
    runtime_config_router,
)
from app.core.config import settings


def create_app() -> FastAPI:
    app = FastAPI(title=settings.app_name)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=[settings.frontend_dev_origin],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(health_router, prefix="/api")
    app.include_router(auth_router, prefix="/api")
    app.include_router(documents_router, prefix="/api")
    app.include_router(index_router, prefix="/api")
    app.include_router(retrieval_router, prefix="/api")
    app.include_router(runtime_config_router, prefix="/api")
    app.include_router(chat_router, prefix="/api")
    return app


app = create_app()
