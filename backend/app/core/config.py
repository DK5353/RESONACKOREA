import os
from pathlib import Path

from dotenv import load_dotenv

# .env 파일 로드 (프로젝트 루트)
_env_path = Path(__file__).resolve().parents[3] / ".env"
load_dotenv(_env_path)


class Settings:
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "INFO")

    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", "sqlite+aiosqlite:///./app.db"
    )

    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "change-me")
    JWT_ACCESS_EXPIRES_MIN: int = int(os.getenv("JWT_ACCESS_EXPIRES_MIN", "15"))
    JWT_REFRESH_EXPIRES_DAYS: int = int(
        os.getenv("JWT_REFRESH_EXPIRES_DAYS", "30")
    )
    JWT_ALGORITHM: str = "HS256"

    STORAGE_DRIVER: str = os.getenv("STORAGE_DRIVER", "local")
    LOCAL_STORAGE_PATH: str = os.getenv("LOCAL_STORAGE_PATH", "./storage")

    MAX_UPLOAD_SIZE: int = 50 * 1024 * 1024  # 50MB
    ALLOWED_EXTENSIONS: set[str] = {
        "jpg", "jpeg", "png", "webp", "gif",
        "pdf",
        "doc", "docx", "xls", "xlsx", "ppt", "pptx",
        "dwg", "dxf",
        "zip", "rar",
    }


settings = Settings()
