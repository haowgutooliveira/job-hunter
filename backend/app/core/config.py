import os
from pathlib import Path
from typing import List

from pydantic import field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict
from typing_extensions import Annotated

ROOT_DIR = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(ROOT_DIR / ".env"), env_file_encoding="utf-8", extra="ignore"
    )

    database_url: str = "sqlite:///./data/jobhunter.db"
    documents_dir: str = "./data/documents"
    max_upload_mb: int = 10
    cors_origins: Annotated[List[str], NoDecode] = ["http://localhost:5180"]

    @field_validator("cors_origins", mode="before")
    @classmethod
    def _split_origins(cls, value):
        if isinstance(value, str):
            return [v.strip() for v in value.split(",") if v.strip()]
        return value

    @field_validator("database_url")
    @classmethod
    def _resolve_sqlite_path(cls, value: str) -> str:
        prefix = "sqlite:///"
        if value.startswith(prefix) and not value.startswith("sqlite:////") and ":memory:" not in value:
            path = value[len(prefix):]
            if not os.path.isabs(path):
                return prefix + str(ROOT_DIR / path)
        return value

    @field_validator("documents_dir")
    @classmethod
    def _resolve_documents_dir(cls, value: str) -> str:
        return value if os.path.isabs(value) else str(ROOT_DIR / value)


def get_settings() -> Settings:
    return Settings()
