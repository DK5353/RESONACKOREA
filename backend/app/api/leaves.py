import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user
from app.database import get_db
from app.models.models import LeaveConfig, LeaveRecord, ScheduleEvent, User
from app.schemas.common import ResponseEnvelope

router = APIRouter(prefix="/api/v1/leaves", tags=["leaves"])


async def _get_total(db: AsyncSession, user_id: str, year: int) -> float:
    result = await db.execute(
        select(LeaveConfig).where(
            LeaveConfig.user_id == user_id,
            LeaveConfig.year == year,
        )
    )
    config = result.scalar_one_or_none()
    return config.total_annual_days if config else 15.0


@router.get("")
async def list_leaves(
    year: int | None = Query(None),
    month: int | None = Query(None),
    user_id: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    query = select(LeaveRecord).order_by(LeaveRecord.date)
    if year and month:
        prefix = f"{year}-{month:02d}"
        query = query.where(LeaveRecord.date.like(f"{prefix}%"))
    if user_id:
        query = query.where(LeaveRecord.user_id == user_id)

    result = await db.execute(query)
    items = result.scalars().all()
    data = [
        {
            "id": r.id,
            "event_id": r.event_id,
            "user_id": r.user_id,
            "leave_type": r.leave_type,
            "date": r.date,
            "total_annual_days": r.total_annual_days,
            "used_days": r.used_days,
            "remaining_days": r.remaining_days,
        }
        for r in items
    ]
    return ResponseEnvelope.success(data)


@router.post("")
async def create_leave(
    date: str = Query(...),
    leave_type: str = Query("annual"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    year = date[:4]
    total_annual_days = await _get_total(db, current_user.id, int(year))

    existing = (
        await db.execute(
            select(func.count())
            .select_from(LeaveRecord)
            .where(
                LeaveRecord.user_id == current_user.id,
                LeaveRecord.date.like(f"{year}%"),
            )
        )
    ).scalar() or 0

    used = existing + (0.5 if leave_type == "half" else 1.0)
    remaining = total_annual_days - used

    event = ScheduleEvent(
        id=str(uuid.uuid4()),
        title=f"연차: {current_user.display_name or current_user.username}",
        event_type="LEAVE",
        start_date=date,
        end_date=date,
        assignee_id=current_user.id,
        color="#8B5CF6",
        created_by=current_user.id,
    )
    db.add(event)

    record = LeaveRecord(
        id=str(uuid.uuid4()),
        event_id=event.id,
        user_id=current_user.id,
        leave_type=leave_type,
        date=date,
        total_annual_days=total_annual_days,
        used_days=used,
        remaining_days=remaining,
    )
    db.add(record)
    await db.commit()
    return ResponseEnvelope.success({
        "id": record.id,
        "used_days": used,
        "remaining_days": remaining,
    })


@router.delete("/{leave_id}")
async def delete_leave(
    leave_id: str,
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(LeaveRecord).where(LeaveRecord.id == leave_id)
    )
    record = result.scalar_one_or_none()
    if not record:
        raise HTTPException(status_code=404, detail="연차 기록을 찾을 수 없습니다")

    if record.event_id:
        ev_result = await db.execute(
            select(ScheduleEvent).where(ScheduleEvent.id == record.event_id)
        )
        ev = ev_result.scalar_one_or_none()
        if ev:
            await db.delete(ev)

    await db.delete(record)
    await db.commit()
    return ResponseEnvelope.success({"deleted": True})


@router.patch("/balance")
async def set_total_annual_days(
    year: int = Query(...),
    total_annual_days: float = Query(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Upsert LeaveConfig
    result = await db.execute(
        select(LeaveConfig).where(
            LeaveConfig.user_id == current_user.id,
            LeaveConfig.year == year,
        )
    )
    config = result.scalar_one_or_none()
    if config:
        config.total_annual_days = total_annual_days
    else:
        config = LeaveConfig(
            id=str(uuid.uuid4()),
            user_id=current_user.id,
            year=year,
            total_annual_days=total_annual_days,
        )
        db.add(config)

    # Update existing leave records too
    records_result = await db.execute(
        select(LeaveRecord).where(
            LeaveRecord.user_id == current_user.id,
            LeaveRecord.date.like(f"{year}%"),
        )
    )
    for r in records_result.scalars().all():
        r.total_annual_days = total_annual_days
        r.remaining_days = total_annual_days - r.used_days

    await db.commit()

    used = (
        await db.execute(
            select(func.count())
            .select_from(LeaveRecord)
            .where(
                LeaveRecord.user_id == current_user.id,
                LeaveRecord.date.like(f"{year}%"),
            )
        )
    ).scalar() or 0

    return ResponseEnvelope.success({
        "total_annual_days": total_annual_days,
        "used_days": used,
        "remaining_days": total_annual_days - used,
    })


@router.get("/balance")
async def get_balance(
    year: int = Query(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    total = await _get_total(db, current_user.id, year)

    used = (
        await db.execute(
            select(func.count())
            .select_from(LeaveRecord)
            .where(
                LeaveRecord.user_id == current_user.id,
                LeaveRecord.date.like(f"{year}%"),
            )
        )
    ).scalar() or 0

    return ResponseEnvelope.success({
        "total_annual_days": total,
        "used_days": used,
        "remaining_days": total - used,
    })
