from pydantic import BaseModel, Field


class DocumentRecord(BaseModel):
    document_id: str
    source_path: str
    source_name: str
    source_type: str
    size_bytes: int
    modified_at: float
    indexed: bool = False
    chunk_count: int = 0
    error: str | None = None


class DocumentListResponse(BaseModel):
    documents: list[DocumentRecord]


class UploadResponse(BaseModel):
    document: DocumentRecord


class IndexStatusResponse(BaseModel):
    indexed_documents: int = 0
    total_chunks: int = 0
    vector_store_ready: bool = False
    manifest_path: str
    chroma_path: str
    errors: list[str] = Field(default_factory=list)


class IndexBuildResponse(IndexStatusResponse):
    scanned_documents: int = 0
    indexed_now: int = 0
    skipped_unchanged: int = 0
    deleted_documents: int = 0


class RuntimeConfigResponse(BaseModel):
    embedding_provider: str
    embedding_model: str
    embedding_dimensions: int | None = None
    retriever_k: int
    chunk_size: int
    chunk_overlap: int
    vector_store: str = "ChromaDB"


class RetrievalRequest(BaseModel):
    query: str
    top_k: int = Field(default=5, ge=1, le=20)
    source_type: str | None = None


class RetrievedChunk(BaseModel):
    chunk_id: str
    text: str
    score: float | None = None
    source_name: str
    source_path: str
    source_type: str
    page: int | None = None
    heading: str | None = None
    chunk_index: int


class RetrievalResponse(BaseModel):
    query: str
    items: list[RetrievedChunk]


class ChatRequest(BaseModel):
    query: str
    top_k: int = Field(default=5, ge=1, le=20)
    source_type: str | None = None


class ChatResponse(BaseModel):
    query: str
    answer: str
    citations: list[RetrievedChunk]
