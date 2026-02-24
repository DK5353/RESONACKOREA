from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    # 스토리지 디렉토리 생성
    storage_path = Path(settings.LOCAL_STORAGE_PATH)
    storage_path.mkdir(parents=True, exist_ok=True)
    (storage_path / "uploads").mkdir(exist_ok=True)
    (storage_path / "avatars").mkdir(exist_ok=True)
    (storage_path / "documents").mkdir(exist_ok=True)

    # DB 테이블 생성 + 기본 카테고리 시드
    from app.database import engine, async_session, Base
    from app.models.models import Category
    from sqlalchemy import select
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with async_session() as session:
        result = await session.execute(
            select(Category).where(Category.menu_type == "MANUAL").limit(1)
        )
        if not result.scalar_one_or_none():
            import uuid
            defaults = [
                ("ISO문서", 1),
                ("부서문서", 2),
            ]
            for name, order in defaults:
                session.add(Category(
                    id=str(uuid.uuid4()),
                    name=name,
                    menu_type="MANUAL",
                    order=order,
                ))
            await session.commit()

    yield


app = FastAPI(
    title="RESONAC 평택공장 통합 포털",
    version="0.1.0",
    lifespan=lifespan,
)

app.router.redirect_slashes = False

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static file serving for uploads
storage_path = Path(settings.LOCAL_STORAGE_PATH)
storage_path.mkdir(parents=True, exist_ok=True)
app.mount("/storage", StaticFiles(directory=str(storage_path)), name="storage")

# Serve frontend static files (production)
static_path = Path(__file__).resolve().parents[1].parent / "static"
if static_path.exists():
    app.mount("/assets", StaticFiles(directory=str(static_path / "assets")), name="assets")

# API routers
from app.api.auth import router as auth_router  # noqa: E402
from app.api.documents import att_router, cat_router  # noqa: E402
from app.api.documents import router as documents_router  # noqa: E402
from app.api.improvements import router as improvements_router  # noqa: E402
from app.api.leaves import router as leaves_router  # noqa: E402
from app.api.maintenance import router as maintenance_router  # noqa: E402
from app.api.repairs import router as repairs_router  # noqa: E402
from app.api.schedules import const_router  # noqa: E402
from app.api.schedules import router as schedules_router  # noqa: E402
from app.api.users import router as users_router  # noqa: E402

app.include_router(auth_router)
app.include_router(users_router)
app.include_router(documents_router)
app.include_router(cat_router)
app.include_router(att_router)
app.include_router(schedules_router)
app.include_router(const_router)
app.include_router(maintenance_router)
app.include_router(leaves_router)
app.include_router(improvements_router)
app.include_router(repairs_router)


@app.get("/health")
async def health():
    return {"status": "healthy"}


# Catch-all for SPA routing (production)
@app.get("/{full_path:path}")
async def serve_spa(full_path: str):
    if full_path.startswith("api/") or full_path.startswith("storage/"):
        from fastapi import HTTPException

        raise HTTPException(status_code=404)
    index_file = static_path / "index.html"
    if index_file.exists():
        from fastapi.responses import HTMLResponse

        return HTMLResponse(index_file.read_text())
    from fastapi import HTTPException

    raise HTTPException(status_code=404)
