from functools import lru_cache

from app.core.config import settings
from app.models.documents import ChatRequest, ChatResponse, RetrievalRequest, RetrievedChunk
from app.rag.retrieval import search

_SYSTEM_PROMPT = (
    "You are a knowledge-base assistant. Answer the user's question using ONLY the "
    "provided context passages. Each passage is labeled with a number like [1], [2]. "
    "Cite the passages you rely on inline using those bracketed numbers. If the context "
    "does not contain the answer, say you cannot find it in the knowledge base. "
    "Reply in the same language as the question."
)


class LLMNotConfiguredError(RuntimeError):
    pass


@lru_cache
def _get_client():
    if not settings.api_key:
        raise LLMNotConfiguredError(
            "LLM API key is not configured. Set API_KEY (and BASE_URL/MODEL) in .env."
        )
    try:
        from openai import OpenAI
    except ImportError as exc:  # pragma: no cover - import guard
        raise RuntimeError(
            "The openai package is required for answer generation. "
            "Install backend requirements before using chat."
        ) from exc

    kwargs: dict[str, str] = {"api_key": settings.api_key}
    if settings.base_url:
        kwargs["base_url"] = settings.base_url
    return OpenAI(**kwargs)


def _build_context(citations: list[RetrievedChunk]) -> str:
    blocks: list[str] = []
    for index, chunk in enumerate(citations, start=1):
        location = chunk.source_name
        if chunk.page:
            location += f" (p.{chunk.page})"
        elif chunk.heading:
            location += f" ({chunk.heading})"
        blocks.append(f"[{index}] {location}\n{chunk.text}")
    return "\n\n".join(blocks)


def answer_question(request: ChatRequest) -> ChatResponse:
    retrieval = search(
        RetrievalRequest(
            query=request.query,
            top_k=request.top_k,
            source_type=request.source_type,
        )
    )
    citations = retrieval.items

    if not citations:
        return ChatResponse(
            query=request.query,
            answer=(
                "我在知识库中找不到与该问题相关的内容。请先在「文档」页上传并构建索引，"
                "或换一种问法。"
            ),
            citations=[],
        )

    client = _get_client()
    context = _build_context(citations)
    completion = client.chat.completions.create(
        model=settings.llm_model,
        messages=[
            {"role": "system", "content": _SYSTEM_PROMPT},
            {
                "role": "user",
                "content": f"Context passages:\n{context}\n\nQuestion: {request.query}",
            },
        ],
        temperature=0.2,
    )
    answer = (completion.choices[0].message.content or "").strip()

    return ChatResponse(query=request.query, answer=answer, citations=citations)
