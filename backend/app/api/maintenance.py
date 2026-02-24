import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user
from app.database import get_db
from app.models.models import (
    EventStatus,
    MaintenanceSchedule,
    MaintenanceStatus,
    ScheduleEvent,
    User,
)
from app.schemas.common import ResponseEnvelope

router = APIRouter(prefix="/api/v1/maintenance", tags=["maintenance"])


@router.get("")
async def list_maintenance(
    year: int | None = Query(None),
    month: int | None = Query(None),
    status: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    query = select(MaintenanceSchedule).order_by(
        MaintenanceSchedule.scheduled_date
    )
    if year and month:
        prefix = f"{year}-{month:02d}"
        query = query.where(MaintenanceSchedule.scheduled_date.like(f"{prefix}%"))
    if status:
        query = query.where(MaintenanceSchedule.status == status)

    result = await db.execute(query)
    items = result.scalars().all()
    data = [
        {
            "id": m.id,
            "event_id": m.event_id,
            "item_name": m.item_name,
            "equipment": m.equipment,
            "line": m.line,
            "scheduled_date": m.scheduled_date,
            "completed_date": m.completed_date,
            "status": m.status,
        }
        for m in items
    ]
    return ResponseEnvelope.success(data)


@router.post("")
async def create_maintenance(
    item_name: str = Query(...),
    scheduled_date: str = Query(...),
    equipment: str | None = Query(None),
    line: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Create linked schedule event
    event = ScheduleEvent(
        id=str(uuid.uuid4()),
        title=f"메인테넌스: {item_name}",
        event_type="MAINTENANCE",
        start_date=scheduled_date,
        end_date=scheduled_date,
        color="#10B981",
        created_by=current_user.id,
    )
    db.add(event)

    m = MaintenanceSchedule(
        id=str(uuid.uuid4()),
        event_id=event.id,
        item_name=item_name,
        equipment=equipment,
        line=line,
        scheduled_date=scheduled_date,
    )
    db.add(m)
    await db.commit()
    return ResponseEnvelope.success({"id": m.id})


@router.patch("/{m_id}/complete")
async def complete_maintenance(
    m_id: str,
    completed_date: str = Query(...),
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(MaintenanceSchedule).where(MaintenanceSchedule.id == m_id)
    )
    m = result.scalar_one_or_none()
    if not m:
        raise HTTPException(status_code=404, detail="메인테넌스 항목을 찾을 수 없습니다")

    m.status = MaintenanceStatus.COMPLETED.value
    m.completed_date = completed_date

    # Update linked schedule event
    if m.event_id:
        ev_result = await db.execute(
            select(ScheduleEvent).where(ScheduleEvent.id == m.event_id)
        )
        ev = ev_result.scalar_one_or_none()
        if ev:
            ev.status = EventStatus.COMPLETED.value

    await db.commit()
    return ResponseEnvelope.success({"id": m.id, "status": m.status})


@router.get("/achievement")
async def get_achievement(
    year: int = Query(...),
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    data = []
    for month in range(1, 13):
        prefix = f"{year}-{month:02d}"
        total = (
            await db.execute(
                select(func.count())
                .select_from(MaintenanceSchedule)
                .where(MaintenanceSchedule.scheduled_date.like(f"{prefix}%"))
            )
        ).scalar() or 0
        completed = (
            await db.execute(
                select(func.count())
                .select_from(MaintenanceSchedule)
                .where(
                    MaintenanceSchedule.scheduled_date.like(f"{prefix}%"),
                    MaintenanceSchedule.status == MaintenanceStatus.COMPLETED.value,
                )
            )
        ).scalar() or 0
        rate = round((completed / total * 100) if total > 0 else 0, 1)
        data.append({
            "month": month,
            "total": total,
            "completed": completed,
            "rate": rate,
        })
    return ResponseEnvelope.success(data)
