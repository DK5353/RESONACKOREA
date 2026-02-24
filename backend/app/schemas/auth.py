from pydantic import BaseModel, EmailStr, Field, field_validator


class RegisterRequest(BaseModel):
    email: EmailStr

    @field_validator("email")
    @classmethod
    def email_must_be_resonac(cls, v: str) -> str:
        if not v.lower().endswith("@resonac.com"):
            raise ValueError("@resonac.com 이메일만 가입할 수 있습니다")
        return v
    password: str = Field(min_length=8, max_length=128)
    username: str = Field(min_length=2, max_length=30)
    department: str | None = None


class LoginRequest(BaseModel):
    email_or_username: str
    password: str


class RefreshRequest(BaseModel):
    refresh_token: str


class LogoutRequest(BaseModel):
    refresh_token: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str


class AccessTokenResponse(BaseModel):
    access_token: str
