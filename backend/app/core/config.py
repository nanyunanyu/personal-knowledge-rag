import os
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


_ENV_FILE = Path(__file__).resolve().parents[3] / ".env"
load_dotenv(_ENV_FILE)


class Settings(BaseSettings):
    app_name: str = "Personal Knowledge RAG"
    app_env: str = "development"
    app_host: str = "127.0.0.1"
    app_port: int = 8000
    frontend_dev_origin: str = "http://127.0.0.1:5173"

    data_dir: Path = Path("./data")
    assets_dir: Path = Path("./assets")
    uploads_dir: Path = Path("./data/uploads")
    chroma_dir: Path = Path("./data/chroma")
    evaluation_dir: Path = Path("./data/evaluation")

    embedding_provider: str = "sentence_transformers"
    embedding_model: str = "BAAI/bge-large-zh-v1.5"
    embedding_fallback_model: str = "BAAI/bge-base-zh-v1.5"
    embedding_base_url: str = Field(
        default_factory=lambda: os.getenv(
            "EMBEDDING_BASE_URL",
            "https://dashscope.aliyuncs.com/compatible-mode/v1",
        )
    )
    embedding_api_key: str = Field(
        default_factory=lambda: os.getenv(
            "EMBEDDING_API_KEY",
            os.getenv("DASHSCOPE_API_KEY", ""),
        )
    )
    embedding_dimensions: int | None = None
    embedding_batch_size: int = 10

    @field_validator("embedding_dimensions", mode="before")
    @classmethod
    def blank_embedding_dimensions(cls, value: object) -> object:
        if value == "":
            return None
        return value

    llm_provider: str = "openai"
    model: str = Field(default_factory=lambda: os.getenv("MODEL", "gpt-4o"))
    base_url: str = Field(default_factory=lambda: os.getenv("BASE_URL", ""))
    api_key: str = Field(default_factory=lambda: os.getenv("API_KEY", ""))

    @property
    def llm_model(self) -> str:
        return self.model

    @property
    def openai_api_key(self) -> str:
        return self.api_key

    @property
    def anthropic_api_key(self) -> str:
        return self.api_key

    @property
    def anthropic_model(self) -> str:
        return self.model

    admin_username: str = "admin"
    admin_password: str = ""
    jwt_secret_key: str = "change-me-in-production"

    chunk_size: int = 800
    chunk_overlap: int = 100
    retriever_k: int = 5
    rerank_enabled: bool = False
    rerank_model: str = "BAAI/bge-reranker-large"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
