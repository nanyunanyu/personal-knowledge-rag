from pathlib import Path

from app.core.config import settings


def project_root() -> Path:
    return Path(__file__).resolve().parents[3]


def resolve_project_path(path: Path) -> Path:
    return path if path.is_absolute() else project_root() / path


def data_dir() -> Path:
    return resolve_project_path(settings.data_dir)


def assets_dir() -> Path:
    return resolve_project_path(settings.assets_dir)


def uploads_dir() -> Path:
    return resolve_project_path(settings.uploads_dir)


def chroma_dir() -> Path:
    return resolve_project_path(settings.chroma_dir)


def manifest_path() -> Path:
    return data_dir() / "index_manifest.json"


def relative_to_project(path: Path) -> str:
    try:
        return path.relative_to(project_root()).as_posix()
    except ValueError:
        return path.as_posix()
