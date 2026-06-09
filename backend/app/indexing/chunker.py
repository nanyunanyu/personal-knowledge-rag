from dataclasses import dataclass


@dataclass(frozen=True)
class TextChunk:
    text: str
    chunk_index: int
    heading: str | None = None
    page: int | None = None


def split_text(
    text: str,
    *,
    chunk_size: int = 800,
    chunk_overlap: int = 100,
    heading: str | None = None,
    page: int | None = None,
) -> list[TextChunk]:
    normalized = "\n".join(line.strip() for line in text.splitlines() if line.strip())
    if not normalized:
        return []

    if len(normalized) <= chunk_size:
        return [TextChunk(text=normalized, chunk_index=0, heading=heading, page=page)]

    chunks: list[TextChunk] = []
    start = 0
    index = 0
    step = max(1, chunk_size - chunk_overlap)

    while start < len(normalized):
        end = min(len(normalized), start + chunk_size)
        window = normalized[start:end]

        # 尽量在中文/英文自然边界截断，减少句子被硬切断。
        if end < len(normalized):
            boundary = max(
                window.rfind("。"),
                window.rfind("；"),
                window.rfind("\n"),
                window.rfind(". "),
                window.rfind("; "),
            )
            if boundary > chunk_size * 0.5:
                end = start + boundary + 1
                window = normalized[start:end]

        chunk_text = window.strip()
        if chunk_text:
            chunks.append(
                TextChunk(
                    text=chunk_text,
                    chunk_index=index,
                    heading=heading,
                    page=page,
                )
            )
            index += 1

        if end >= len(normalized):
            break
        start = max(0, end - chunk_overlap)

    return chunks
