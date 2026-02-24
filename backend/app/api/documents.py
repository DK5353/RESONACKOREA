import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.security import get_current_user
from app.database import get_db
from app.models.models import Attachment, Category, Document, User
from app.schemas.common import ResponseEnvelope
from app.storage.local import save_file

router = APIRouter(prefix="/api/v1/documents", tags=["documents"])


@router.get("")
async def list_documents(
    menu_type: str = Query(..., description="MANUAL or DRAWING"),
    category_id: str | None = None,
    search: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    query = (
        select(Document)
        .where(Document.menu_type == menu_type)
        .options(selectinload(Document.author), selectinload(Document.category))
    )
    count_query = (
        select(func.count()).select_from(Document).where(Document.menu_type == menu_type)
    )

    if category_id:
        query = query.where(Document.category_id == category_id)
        count_query = count_query.where(Document.category_id == category_id)

    if search:
        search_filter = or_(
            Document.title.ilike(f"%{search}%"),
            Document.tags.ilike(f"%{search}%"),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    total = (await db.execute(count_query)).scalar() or 0

    query = (
        query.order_by(Document.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    result = await db.execute(query)
    docs = result.scalars().all()

    items = []
    for doc in docs:
        items.append({
            "id": doc.id,
            "title": doc.title,
            "category_id": doc.category_id,
            "category_name": doc.category.name if doc.category else None,
            "author": doc.author.display_name if doc.author else None,
            "author_id": doc.author_id,
            "content": doc.content,
            "version": doc.version,
            "tags": doc.tags.split(",") if doc.tags else [],
            "menu_type": doc.menu_type,
            "created_at": doc.created_at.isoformat() if doc.created_at else None,
            "updated_at": doc.updated_at.isoformat() if doc.updated_at else None,
        })

    return ResponseEnvelope.success({
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
    })


@router.post("")
async def create_document(
    title: str = Query(...),
    menu_type: str = Query(...),
    content: str | None = Query(None),
    category_id: str | None = Query(None),
    version: str = Query("1.0"),
    tags: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = Document(
        id=str(uuid.uuid4()),
        title=title,
        category_id=category_id,
        author_id=current_user.id,
        content=content,
        version=version,
        tags=tags,
        menu_type=menu_type,
    )
    db.add(doc)
    await db.commit()
    await db.refresh(doc)
    return ResponseEnvelope.success({
        "id": doc.id,
        "title": doc.title,
        "menu_type": doc.menu_type,
    })


@router.get("/{doc_id}")
async def get_document(
    doc_id: str,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Document)
        .where(Document.id == doc_id)
        .options(
            selectinload(Document.author),
            selectinload(Document.category),
            selectinload(Document.attachments),
        )
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="문서를 찾을 수 없습니다")

    attachments = [
        {
            "id": a.id,
            "filename": a.filename,
            "original_name": a.original_name,
            "file_path": a.file_path,
            "file_size": a.file_size,
            "mime_type": a.mime_type,
        }
        for a in doc.attachments
    ]

    return ResponseEnvelope.success({
        "id": doc.id,
        "title": doc.title,
        "category_id": doc.category_id,
        "category_name": doc.category.name if doc.category else None,
        "author": doc.author.display_name if doc.author else None,
        "author_id": doc.author_id,
        "content": doc.content,
        "version": doc.version,
        "tags": doc.tags.split(",") if doc.tags else [],
        "menu_type": doc.menu_type,
        "attachments": attachments,
        "created_at": doc.created_at.isoformat() if doc.created_at else None,
        "updated_at": doc.updated_at.isoformat() if doc.updated_at else None,
    })


@router.put("/{doc_id}")
async def update_document(
    doc_id: str,
    title: str | None = Query(None),
    content: str | None = Query(None),
    category_id: str | None = Query(None),
    version: str | None = Query(None),
    tags: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Document).where(Document.id == doc_id))
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="문서를 찾을 수 없습니다")

    if title is not None:
        doc.title = title
    if content is not None:
        doc.content = content
    if category_id is not None:
        doc.category_id = category_id
    if version is not None:
        doc.version = version
    if tags is not None:
        doc.tags = tags

    await db.commit()
    await db.refresh(doc)
    return ResponseEnvelope.success({"id": doc.id, "title": doc.title})


@router.delete("/{doc_id}")
async def delete_document(
    doc_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Document).where(Document.id == doc_id))
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="문서를 찾을 수 없습니다")
    await db.delete(doc)
    await db.commit()
    return ResponseEnvelope.success({"deleted": True})


@router.post("/{doc_id}/attachments")
async def upload_attachment(
    doc_id: str,
    file: UploadFile,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Document).where(Document.id == doc_id))
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="문서를 찾을 수 없습니다")

    file_info = await save_file(file)
    attachment = Attachment(
        id=file_info["id"],
        document_id=doc_id,
        filename=file_info["filename"],
        original_name=file_info["original_name"],
        file_path=file_info["file_path"],
        file_size=file_info["file_size"],
        mime_type=file_info["mime_type"],
    )
    db.add(attachment)
    await db.commit()
    return ResponseEnvelope.success({
        "id": attachment.id,
        "filename": attachment.filename,
        "original_name": attachment.original_name,
        "file_path": attachment.file_path,
        "file_size": attachment.file_size,
    })


# ── Categories ──────────────────────────────────────────

cat_router = APIRouter(prefix="/api/v1/categories", tags=["categories"])


@cat_router.get("")
async def list_categories(
    menu_type: str = Query(...),
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Category)
        .where(Category.menu_type == menu_type)
        .order_by(Category.order)
    )
    cats = result.scalars().all()
    items = [
        {
            "id": c.id,
            "name": c.name,
            "parent_id": c.parent_id,
            "menu_type": c.menu_type,
            "order": c.order,
        }
        for c in cats
    ]
    return ResponseEnvelope.success(items)


@cat_router.post("")
async def create_category(
    name: str = Query(...),
    menu_type: str = Query(...),
    parent_id: str | None = Query(None),
    order: int = Query(0),
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    cat = Category(
        id=str(uuid.uuid4()),
        name=name,
        menu_type=menu_type,
        parent_id=parent_id,
        order=order,
    )
    db.add(cat)
    await db.commit()
    await db.refresh(cat)
    return ResponseEnvelope.success({"id": cat.id, "name": cat.name})


@cat_router.put("/{cat_id}")
async def update_category(
    cat_id: str,
    name: str | None = Query(None),
    order: int | None = Query(None),
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Category).where(Category.id == cat_id))
    cat = result.scalar_one_or_none()
    if not cat:
        raise HTTPException(status_code=404, detail="카테고리를 찾을 수 없습니다")
    if name is not None:
        cat.name = name
    if order is not None:
        cat.order = order
    await db.commit()
    return ResponseEnvelope.success({"id": cat.id, "name": cat.name})


@cat_router.delete("/{cat_id}")
async def delete_category(
    cat_id: str,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Category).where(Category.id == cat_id))
    cat = result.scalar_one_or_none()
    if not cat:
        raise HTTPException(status_code=404, detail="카테고리를 찾을 수 없습니다")
    # 해당 카테고리의 문서는 카테고리 미지정으로 전환
    docs_result = await db.execute(
        select(Document).where(Document.category_id == cat_id)
    )
    for doc in docs_result.scalars().all():
        doc.category_id = None
    await db.delete(cat)
    await db.commit()
    return ResponseEnvelope.success({"deleted": True})


@router.delete("/attachments/{att_id}")
async def delete_attachment(
    att_id: str,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Attachment).where(Attachment.id == att_id))
    att = result.scalar_one_or_none()
    if not att:
        raise HTTPException(status_code=404, detail="첨부파일을 찾을 수 없습니다")

    from pathlib import Path as FilePath
    file_full_path = FilePath(att.file_path.lstrip("/"))
    if file_full_path.exists():
        file_full_path.unlink()

    await db.delete(att)
    await db.commit()
    return ResponseEnvelope.success({"deleted": True})


# ── Attachments download ────────────────────────────────

att_router = APIRouter(prefix="/api/v1/attachments", tags=["attachments"])


@att_router.get("/{att_id}/download")
async def download_attachment(
    att_id: str,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Attachment).where(Attachment.id == att_id))
    att = result.scalar_one_or_none()
    if not att:
        raise HTTPException(status_code=404, detail="첨부파일을 찾을 수 없습니다")

    from pathlib import Path

    from fastapi.responses import FileResponse

    file_full_path = Path(att.file_path.lstrip("/"))
    if not file_full_path.exists():
        raise HTTPException(status_code=404, detail="파일이 존재하지 않습니다")

    return FileResponse(
        path=str(file_full_path),
        filename=att.original_name,
        media_type=att.mime_type or "application/octet-stream",
    )
