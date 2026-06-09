from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class ParsedSection:
    text: str
    heading: str | None = None
    page: int | None = None


@dataclass(frozen=True)
class ParsedDocument:
    sections: list[ParsedSection]
    source_type: str
    title: str


def parse_document(path: Path) -> ParsedDocument:
    suffix = path.suffix.lower()
    if suffix in {".md", ".markdown"}:
        return parse_markdown(path)
    if suffix == ".pdf":
        return parse_pdf(path)
    if suffix == ".txt":
        return ParsedDocument(
            sections=[ParsedSection(text=path.read_text(encoding="utf-8"))],
            source_type="text",
            title=path.stem,
        )
    raise ValueError(f"Unsupported document type: {path.suffix}")


def parse_markdown(path: Path) -> ParsedDocument:
    text = path.read_text(encoding="utf-8")
    sections: list[ParsedSection] = []
    current_heading: str | None = None
    current_lines: list[str] = []

    for line in text.splitlines():
        if line.startswith("#"):
            if current_lines:
                sections.append(
                    ParsedSection(text="\n".join(current_lines).strip(), heading=current_heading)
                )
                current_lines = []
            current_heading = line.lstrip("#").strip() or current_heading
        current_lines.append(line)

    if current_lines:
        sections.append(ParsedSection(text="\n".join(current_lines).strip(), heading=current_heading))

    return ParsedDocument(
        sections=[section for section in sections if section.text],
        source_type="markdown",
        title=path.stem,
    )


def parse_pdf(path: Path) -> ParsedDocument:
    try:
        import fitz
    except ImportError as exc:
        raise RuntimeError("PyMuPDF is required to parse PDF files. Install backend requirements.") from exc

    sections: list[ParsedSection] = []
    with fitz.open(path) as document:
        for page_index, page in enumerate(document, start=1):
            text = page.get_text("text").strip()
            if text:
                sections.append(ParsedSection(text=text, page=page_index))

    return ParsedDocument(sections=sections, source_type="pdf", title=path.stem)
