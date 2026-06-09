import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any


@dataclass(frozen=True)
class ManifestEntry:
    source_path: str
    file_hash: str
    source_type: str
    chunk_ids: list[str]
    chunk_count: int
    error: str | None = None


class IndexManifest:
    def __init__(self, path: Path) -> None:
        self.path = path
        self.data = self._load()

    def _load(self) -> dict[str, Any]:
        if not self.path.exists():
            return {"version": 1, "documents": {}}
        return json.loads(self.path.read_text(encoding="utf-8"))

    @property
    def documents(self) -> dict[str, Any]:
        return self.data.setdefault("documents", {})

    def get(self, source_path: str) -> dict[str, Any] | None:
        value = self.documents.get(source_path)
        return value if isinstance(value, dict) else None

    def set(self, source_path: str, entry: dict[str, Any]) -> None:
        self.documents[source_path] = entry

    def remove(self, source_path: str) -> None:
        self.documents.pop(source_path, None)

    def save(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        tmp_path = self.path.with_suffix(".tmp")
        tmp_path.write_text(json.dumps(self.data, ensure_ascii=False, indent=2), encoding="utf-8")
        tmp_path.replace(self.path)
