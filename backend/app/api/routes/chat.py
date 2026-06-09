from fastapi import APIRouter, HTTPException

from app.models.documents import ChatRequest, ChatResponse
from app.rag.answer import LLMNotConfiguredError, answer_question

router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("/ask", response_model=ChatResponse)
def ask(request: ChatRequest) -> ChatResponse:
    try:
        return answer_question(request)
    except LLMNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001 - surface a readable error to the UI
        raise HTTPException(status_code=502, detail=f"Answer generation failed: {exc}") from exc
