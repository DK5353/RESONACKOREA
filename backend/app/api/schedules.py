import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.security import get_current_user
from app.database import get_db
from app.models.models import ConstructionSchedule, ScheduleEvent, User
from app.schemas.common import ResponseEnvelope

router = APIRouter(prefix="/api/v1/schedules", tags=["schedules"])


def _event_to_dict(ev: ScheduleEvent) -> dict:
    return {
        "id": ev.id,
        "title": ev.title,
        "event_type": ev.event_type,
        "start_date": ev.start_date,
        "end_date": ev.end_date,
        "status": ev.status,
        "assignee_id": ev.assignee_id,
        "assignee_name": ev.assignee.display_name if ev.assignee else None,
        "color": ev.color,
        "description": ev.description,
        "created_by": ev.created_by,
        "created_at": ev.created_at.isoformat() if ev.created_at else None,
    }


@router.get("")
async def list_schedules(
    start: str | None = Query(None, description="YYYY-MM-DD"),
    end: str | None = Query(None, description="YYYY-MM-DD"),
    event_type: str | None = None,
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    query = select(ScheduleEvent).options(selectinload(ScheduleEvent.assignee))
    if start:
        query = query.where(ScheduleEvent.end_date >= start)
    if end:
        query = query.where(ScheduleEvent.start_date <= end)
    if event_type:
        query = query.where(ScheduleEvent.event_type == event_type)

    query = query.order_by(ScheduleEvent.start_date)
    result = await db.execute(query)
    events = result.scalars().all()
    return ResponseEnvelope.success([_event_to_dict(e) for e in events])


@router.post("")
async def create_schedule(
    title: str = Query(...),
    event_type: str = Query(...),
    start_date: str = Query(...),
    end_date: str = Query(...),
    status: str = Query("SCHEDULED"),
    assignee_id: str | None = Query(None),
    color: str = Query("#3B82F6"),
    description: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ev = ScheduleEvent(
        id=str(uuid.uuid4()),
        title=title,
        event_type=event_type,
        start_date=start_date,
        end_date=end_date,
        status=status,
        assignee_id=assignee_id,
        color=color,
        description=description,
        created_by=current_user.id,
    )
    db.add(ev)
    await db.commit()
    await db.refresh(ev)
    return ResponseEnvelope.success({"id": ev.id, "title": ev.title})


@router.put("/{event_id}")
async def update_schedule(
    event_id: str,
    title: str | None = Query(None),
    start_date: str | None = Query(None),
    end_date: str | None = Query(None),
    status: str | None = Query(None),
    assignee_id: str | None = Query(None),
    color: str | None = Query(None),
    description: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(ScheduleEvent).where(ScheduleEvent.id == event_id)
    )
    ev = result.scalar_one_or_none()
    if not ev:
        raise HTTPException(status_code=404, detail="스케줄을 찾을 수 없습니다")

    for field, value in {
        "title": title, "start_date": start_date, "end_date": end_date,
        "status": status, "assignee_id": assignee_id, "color": color,
        "description": description,
    }.items():
        if value is not None:
            setattr(ev, field, value)

    await db.commit()
    return ResponseEnvelope.success({"id": ev.id})


@router.delete("/{event_id}")
async def delete_schedule(
    event_id: str,
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(ScheduleEvent).where(ScheduleEvent.id == event_id)
    )
    ev = result.scalar_one_or_none()
    if not ev:
        raise HTTPException(status_code=404, detail="스케줄을 찾을 수 없습니다")
    await db.delete(ev)
    await db.commit()
    return ResponseEnvelope.success({"deleted": True})


@router.get("/export")
async def export_schedules(
    start: str | None = Query(None),
    end: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    from app.services.excel_export import export_schedules_to_excel

    query = select(ScheduleEvent).options(selectinload(ScheduleEvent.assignee))
    if start:
        query = query.where(ScheduleEvent.end_date >= start)
    if end:
        query = query.where(ScheduleEvent.start_date <= end)
    query = query.order_by(ScheduleEvent.start_date)
    result = await db.execute(query)
    events = result.scalars().all()

    file_path = export_schedules_to_excel(events)

    from fastapi.responses import FileResponse

    return FileResponse(
        path=file_path,
        filename="schedules.xlsx",
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    )


# ── Construction Schedule ────────────────────────────────

const_router = APIRouter(prefix="/api/v1/construction", tags=["construction"])


@const_router.get("")
async def list_construction(
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(ConstructionSchedule)
        .options(selectinload(ConstructionSchedule.event))
        .order_by(ConstructionSchedule.gantt_order)
    )
    items = result.scalars().all()
    data = []
    for item in items:
        data.append({
            "id": item.id,
            "event_id": item.event_id,
            "project_name": item.project_name,
            "contractor": item.contractor,
            "location": item.location,
            "line": item.line,
            "progress_pct": item.progress_pct,
            "gantt_order": item.gantt_order,
            "start_date": item.event.start_date if item.event else None,
            "end_date": item.event.end_date if item.event else None,
            "status": item.event.status if item.event else None,
        })
    return ResponseEnvelope.success(data)


@const_router.post("")
async def create_construction(
    project_name: str = Query(...),
    start_date: str = Query(...),
    end_date: str = Query(...),
    contractor: str | None = Query(None),
    location: str | None = Query(None),
    line: str | None = Query(None),
    progress_pct: int = Query(0),
    gantt_order: int = Query(0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    event = ScheduleEvent(
        id=str(uuid.uuid4()),
        title=project_name,
        event_type="CONSTRUCTION",
        start_date=start_date,
        end_date=end_date,
        color="#F59E0B",
        created_by=current_user.id,
    )
    db.add(event)

    cs = ConstructionSchedule(
        id=str(uuid.uuid4()),
        event_id=event.id,
        project_name=project_name,
        contractor=contractor,
        location=location,
        line=line,
        progress_pct=progress_pct,
        gantt_order=gantt_order,
    )
    db.add(cs)
    await db.commit()
    return ResponseEnvelope.success({"id": cs.id, "event_id": event.id})


@const_router.put("/{cs_id}")
async def update_construction(
    cs_id: str,
    project_name: str | None = Query(None),
    contractor: str | None = Query(None),
    location: str | None = Query(None),
    line: str | None = Query(None),
    progress_pct: int | None = Query(None),
    gantt_order: int | None = Query(None),
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(ConstructionSchedule).where(ConstructionSchedule.id == cs_id)
    )
    cs = result.scalar_one_or_none()
    if not cs:
        raise HTTPException(status_code=404, detail="공사 스케줄을 찾을 수 없습니다")

    for field, value in {
        "project_name": project_name, "contractor": contractor,
        "location": location, "line": line,
        "progress_pct": progress_pct, "gantt_order": gantt_order,
    }.items():
        if value is not None:
            setattr(cs, field, value)

    await db.commit()
    return ResponseEnvelope.success({"id": cs.id})
