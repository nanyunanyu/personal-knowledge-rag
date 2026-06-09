from fastapi import APIRouter, UploadFile

from app.indexing.service import delete_document, list_documents, save_upload
from app.models.documents import DocumentListResponse, UploadResponse

router = APIRouter(prefix="/documents", tags=["documents"])


@router.get("", response_model=DocumentListResponse)
def read_documents() -> DocumentListResponse:
    return DocumentListResponse(documents=list_documents())


@router.post("/upload", response_model=UploadResponse)
async def upload_document(file: UploadFile) -> UploadResponse:
    return UploadResponse(document=await save_upload(file))


@router.delete("/{document_id}")
def remove_document(document_id: str) -> dict[str, str]:
    delete_document(document_id)
    return {"status": "deleted", "document_id": document_id}
