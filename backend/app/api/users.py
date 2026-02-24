from fastapi import APIRouter, Depends, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user
from app.database import get_db
from app.models.models import User
from app.schemas.common import ResponseEnvelope
from app.schemas.user import UpdateProfileRequest, UserOut

router = APIRouter(prefix="/api/v1/users", tags=["users"])


@router.get("/me")
async def get_me(current_user: User = Depends(get_current_user)):
    return ResponseEnvelope.success(
        UserOut.model_validate(current_user).model_dump(mode="json")
    )


@router.patch("/me")
async def update_me(
    body: UpdateProfileRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    update_data = body.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(current_user, key, value)
    await db.commit()
    await db.refresh(current_user)
    return ResponseEnvelope.success(
        UserOut.model_validate(current_user).model_dump(mode="json")
    )


@router.post("/me/avatar")
async def upload_avatar(
    file: UploadFile,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    from app.storage.local import save_avatar

    avatar_url = await save_avatar(file, current_user.id)
    current_user.avatar_url = avatar_url
    await db.commit()
    await db.refresh(current_user)
    return ResponseEnvelope.success({"avatar_url": avatar_url})
