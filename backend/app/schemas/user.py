from datetime import datetime

from pydantic import BaseModel


class UserOut(BaseModel):
    id: str
    email: str
    username: str
    display_name: str | None = None
    department: str | None = None
    role: str = "member"
    avatar_url: str | None = None
    is_active: bool = True
    created_at: datetime

    model_config = {"from_attributes": True}


class UpdateProfileRequest(BaseModel):
    display_name: str | None = None
    department: str | None = None
    avatar_url: str | None = None
