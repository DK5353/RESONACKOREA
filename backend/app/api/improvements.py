import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user
from app.database import get_db
from app.models.models import EquipmentImprovement, User
from app.schemas.common import ResponseEnvelope

router = APIRouter(prefix="/api/v1/improvements", tags=["improvements"])


def _item_to_dict(item: EquipmentImprovement) -> dict:
    return {
        "id": item.id,
        "year": item.year,
        "title": item.title,
        "location": item.location,
        "line": item.line,
        "equipment": item.equipment,
        "target_date": item.target_date,
        "completion_date": item.completion_date,
        "status": item.status,
        "result": item.result,
        "created_at": item.created_at.isoformat() if item.created_at else None,
    }


@router.get("")
async def list_improvements(
    year: int | None = Query(None),
    status: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    query = select(EquipmentImprovement)
    count_q = select(func.count()).select_from(EquipmentImprovement)

    if year:
        query = query.where(EquipmentImprovement.year == year)
        count_q = count_q.where(EquipmentImprovement.year == year)
    if status:
        query = query.where(EquipmentImprovement.status == status)
        count_q = count_q.where(EquipmentImprovement.status == status)

    total = (await db.execute(count_q)).scalar() or 0
    query = (
        query.order_by(EquipmentImprovement.created_at.desc())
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
async def create_improvement(
    year: int = Query(...),
    title: str = Query(...),
    location: str | None = Query(None),
    line: str | None = Query(None),
    equipment: str | None = Query(None),
    target_date: str | None = Query(None),
    status: str = Query("PLANNED"),
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    item = EquipmentImprovement(
        id=str(uuid.uuid4()),
        year=year,
        title=title,
        location=location,
        line=line,
        equipment=equipment,
        target_date=target_date,
        status=status,
    )
    db.add(item)
    await db.commit()
    return ResponseEnvelope.success({"id": item.id})


@router.put("/{item_id}")
async def update_improvement(
    item_id: str,
    title: str | None = Query(None),
    location: str | None = Query(None),
    line: str | None = Query(None),
    equipment: str | None = Query(None),
    target_date: str | None = Query(None),
    completion_date: str | None = Query(None),
    status: str | None = Query(None),
    result: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    res = await db.execute(
        select(EquipmentImprovement).where(EquipmentImprovement.id == item_id)
    )
    item = res.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="개선 항목을 찾을 수 없습니다")

    for field, value in {
        "title": title, "location": location, "line": line,
        "equipment": equipment, "target_date": target_date,
        "completion_date": completion_date, "status": status, "result": result,
    }.items():
        if value is not None:
            setattr(item, field, value)

    await db.commit()
    return ResponseEnvelope.success({"id": item.id})


@router.delete("/{item_id}")
async def delete_improvement(
    item_id: str,
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    res = await db.execute(
        select(EquipmentImprovement).where(EquipmentImprovement.id == item_id)
    )
    item = res.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="개선 항목을 찾을 수 없습니다")
    await db.delete(item)
    await db.commit()
    return ResponseEnvelope.success({"deleted": True})


@router.get("/dashboard")
async def improvement_dashboard(
    year: int = Query(...),
    db: AsyncSession = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    total = (
        await db.execute(
            select(func.count())
            .select_from(EquipmentImprovement)
            .where(EquipmentImprovement.year == year)
        )
    ).scalar() or 0
    completed = (
        await db.execute(
            select(func.count())
            .select_from(EquipmentImprovement)
            .where(
                EquipmentImprovement.year == year,
                EquipmentImprovement.status == "COMPLETED",
            )
        )
    ).scalar() or 0
    in_progress = (
        await db.execute(
            select(func.count())
            .select_from(EquipmentImprovement)
            .where(
                EquipmentImprovement.year == year,
                EquipmentImprovement.status == "IN_PROGRESS",
            )
        )
    ).scalar() or 0

    return ResponseEnvelope.success({
        "total": total,
        "completed": completed,
        "in_progress": in_progress,
        "planned": total - completed - in_progress,
        "completion_rate": round((completed / total * 100) if total > 0 else 0, 1),
    })
