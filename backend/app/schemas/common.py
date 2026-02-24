from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from pydantic import BaseModel, Field


class ResponseEnvelope(BaseModel):
    status: str = "success"
    data: Any = None
    error: str | None = None
    metadata: dict = Field(default_factory=dict)

    @classmethod
    def success(cls, data: Any = None) -> "ResponseEnvelope":
        return cls(
            status="success",
            data=data,
            metadata={
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "version": "0.1.0",
                "request_id": str(uuid4()),
            },
        )

    @classmethod
    def fail(cls, message: str, status_code: int = 400) -> "ResponseEnvelope":
        return cls(
            status="error",
            error=message,
            metadata={
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "version": "0.1.0",
                "request_id": str(uuid4()),
            },
        )


class CursorParams(BaseModel):
    cursor: str | None = None
    limit: int = Field(default=20, ge=1, le=50)


class CursorResponse(BaseModel):
    items: list[Any]
    next_cursor: str | None = None
