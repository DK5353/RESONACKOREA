import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.security import get_current_user
from app.database import get_db
from app.models.models import RepairLog, User
from app.schemas.common import ResponseEnvelope

router = APIRouter(prefix="/api/v1/repairs", tags=["repairs"])


def _item_to_dict(item: RepairLog) -> dict:
    return {
        "id": item.id,
        "year": item.year,
        "repair_date": item.repair_date,
        "equipment": item.equipment,
        "line": item.line,
        "failure_description": item.failure_description,
        "cause": item.cause,
        "repair_content": item.repair_content,
        "downtime_hours": item.downtime_hours,
        "response_time_hours": item.response_time_hours,
        "repair_cost": item.repair_cost,
        "repairer_id": item.repairer_id,
        "repairer_name": item.repairer.display_name if item.repairer else None,
        "status": item.status,
        "created_at": item.created_at.isoformat() if item.created_at else None,
    }


@router.get("")
async def list_repairs(
    year: int | None = Query(None),
    status: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    query = select(RepairLog).options(selectinload(RepairLog.repairer))
    count_q = select(func.count()).select_from(RepairLog)

    if year:
        query = query.where(RepairLog.year == year)
        count_q = count_q.where(RepairLog.year == year)
    if status:
        query = query.where(RepairLog.status == status)
        count_q = count_q.where(RepairLog.status == status)

    total = (await db.execute(count_q)).scalar() or 0
    query = (
        query.order_by(RepairLog.repair_date.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    result = await db.execute(query)
    items = [_item_to_dict(i) for i in result.scalars().all()]

    return ResponseEnvelope.success({
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
    })


@router.post("")
async def create_repair(
    year: int = Query(...),
    repair_date: str = Query(...),
    equipment: str = Query(...),
    line: str | None = Query(None),
    failure_description: str | None = Query(None),
    cause: str | None = Query(None),
    repair_content: str | None = Query(None),
    downtime_hours: float = Query(0),
    response_time_hours: float = Query(0),
    repair_cost: float = Query(0),
    status: str = Query("REPORTED"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    item = RepairLog(
        id=str(uuid.uuid4()),
        year=year,
        repair_date=repair_date,
        equipment=equipment,
        line=line,
        failure_description=failure_description,
        cause=cause,
        repair_content=repair_content,
        downtime_hours=downtime_hours,
        response_time_hours=response_time_hours,
        repair_cost=repair_cost,
        repairer_id=current_user.id,
        status=status,
    )
    db.add(item)
    await db.commit()
    return ResponseEnvelope.success({"id": item.id})


@router.put("/{item_id}")
async def update_repair(
    item_id: str,
    equipment: str | None = Query(None),
    line: str | None = Query(None),
    failure_description: str | None = Query(None),
    cause: str | None = Query(None),
    repair_content: str | None = Query(None),
    downtime_hours: float | None = Query(None),
    response_time_hours: float | None = Query(None),
    repair_cost: float | None = Query(None),
    status: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    res = await db.execute(select(RepairLog).where(RepairLog.id == item_id))
    item = res.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="수리 기록을 찾을 수 없습니다")

    for field, value in {
        "equipment": equipment, "line": line,
        "failure_description": failure_description, "cause": cause,
        "repair_content": repair_content, "downtime_hours": downtime_hours,
        "response_time_hours": response_time_hours, "repair_cost": repair_cost,
        "status": status,
    }.items():
        if value is not None:
            setattr(item, field, value)

    await db.commit()
    return ResponseEnvelope.success({"id": item.id})


@router.delete("/{item_id}")
async def delete_repair(
    item_id: str,
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    res = await db.execute(select(RepairLog).where(RepairLog.id == item_id))
    item = res.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="수리 기록을 찾을 수 없습니다")
    await db.delete(item)
    await db.commit()
    return ResponseEnvelope.success({"deleted": True})


@router.get("/dashboard")
async def repair_dashboard(
    year: int = Query(...),
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    total = (
        await db.execute(
            select(func.count())
            .select_from(RepairLog)
            .where(RepairLog.year == year)
        )
    ).scalar() or 0

    avg_downtime = (
        await db.execute(
            select(func.avg(RepairLog.downtime_hours))
            .where(RepairLog.year == year)
        )
    ).scalar() or 0

    avg_response = (
        await db.execute(
            select(func.avg(RepairLog.response_time_hours))
            .where(RepairLog.year == year)
        )
    ).scalar() or 0

    total_cost = (
        await db.execute(
            select(func.sum(RepairLog.repair_cost))
            .where(RepairLog.year == year)
        )
    ).scalar() or 0

    return ResponseEnvelope.success({
        "total_repairs": total,
        "avg_downtime_hours": round(float(avg_downtime), 1),
        "avg_response_hours": round(float(avg_response), 1),
        "total_cost": round(float(total_cost), 0),
    })
