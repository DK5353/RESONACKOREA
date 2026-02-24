import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)
from app.database import get_db
from app.models.models import Department, User
from app.schemas.auth import (
    AccessTokenResponse,
    LoginRequest,
    LogoutRequest,
    RefreshRequest,
    RegisterRequest,
)
from app.schemas.common import ResponseEnvelope
from app.schemas.user import UserOut

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


@router.post("/register")
async def register(body: RegisterRequest, db: AsyncSession = Depends(get_db)):
    # 중복 체크
    result = await db.execute(
        select(User).where(
            or_(User.email == body.email, User.username == body.username)
        )
    )
    existing = result.scalar_one_or_none()
    if existing:
        if existing.email == body.email:
            raise HTTPException(status_code=409, detail="이미 사용 중인 이메일입니다")
        raise HTTPException(status_code=409, detail="이미 사용 중인 사용자명입니다")

    department = body.department or Department.PRODUCTION.value

    user = User(
        id=str(uuid.uuid4()),
        email=body.email,
        username=body.username,
        password_hash=hash_password(body.password),
        display_name=body.username,
        department=department,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    return ResponseEnvelope.success(
        {
            "user": UserOut.model_validate(user).model_dump(mode="json"),
            "access_token": create_access_token(user.id),
            "refresh_token": create_refresh_token(user.id),
        }
    )


@router.post("/login")
async def login(body: LoginRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(User).where(
            or_(
                User.email == body.email_or_username,
                User.username == body.email_or_username,
            )
        )
    )
    user = result.scalar_one_or_none()
    if user is None or not verify_password(body.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="이메일/사용자명 또는 비밀번호가 올바르지 않습니다",
        )

    return ResponseEnvelope.success(
        {
            "user": UserOut.model_validate(user).model_dump(mode="json"),
            "access_token": create_access_token(user.id),
            "refresh_token": create_refresh_token(user.id),
        }
    )


@router.post("/refresh")
async def refresh(body: RefreshRequest):
    payload = decode_token(body.refresh_token)
    if payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="유효하지 않은 리프레시 토큰입니다",
        )
    user_id = payload.get("sub")
    return ResponseEnvelope.success(
        AccessTokenResponse(access_token=create_access_token(user_id)).model_dump()
    )


@router.post("/logout")
async def logout(body: LogoutRequest):
    return ResponseEnvelope.success({"message": "로그아웃 되었습니다"})
