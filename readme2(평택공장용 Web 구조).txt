RESONAC 평택공장 통합 포털 (v0.1.0)

  목적: 생산기술부의 지식 + 성과 + 실행 데이터를 통합 관리하는 내부 전용 시스템

  기술 스택

  - Frontend: React 19, TypeScript, Vite 7, TailwindCSS v4, Recharts
  - Backend: Python 3.12, FastAPI, SQLAlchemy 2.0 (async), Alembic
  - DB: SQLite (개발) / PostgreSQL (운영)
  - 인증: JWT (Access + Refresh Token), RBAC
  - 배포: Docker, Railway

  프로젝트 구조

  RESONAC KOREA/
  ├── backend/app/
  │   ├── api/          # auth, documents, improvements, leaves, maintenance, repairs, schedules, users
  │   ├── core/         # config, rbac, security
  │   ├── models/       # DB 모델 (models.py)
  │   ├── schemas/      # auth, common, user
  │   ├── services/     # excel_export
  │   ├── storage/      # local 파일 저장
  │   ├── database.py
  │   └── main.py
  ├── frontend/src/
  │   ├── api/          # auth, client, documents, schedules
  │   ├── components/   # common (FileUploader, Pagination, ProtectedRoute, SearchBar, Toast)
  │   │                 # layout (AppLayout, Header, Sidebar)
  │   ├── pages/        # 12개 페이지 (Home, Login, Register, Document CRUD, Schedule, Construction, Maintenance, Leave,
   Improvement, Repair)
  │   ├── stores/       # authStore
  │   └── types/        # auth, common
  ├── db/               # ERD.md, migrations
  ├── design/           # README.md, reference.png
  ├── scripts/          # dev.sh, install.sh, test.sh
  ├── Dockerfile        # 멀티스테이지 빌드 (Node→Python)
  └── railway.toml      # Railway 배포 설정

  주요 메뉴 (Phase 1 - 8개)
  ┌────────────────────┬───────────────┬─────────────────────────────┐
  │        메뉴        │     경로      │            설명             │
  ├────────────────────┼───────────────┼─────────────────────────────┤
  │ 생산기술 매뉴얼    │ /manuals      │ 문서 CRUD, 파일 첨부        │
  ├────────────────────┼───────────────┼─────────────────────────────┤
  │ 장치/건축 도면     │ /drawings     │ 도면 CRUD, 파일 첨부        │
  ├────────────────────┼───────────────┼─────────────────────────────┤
  │ 전체 스케줄        │ /schedules    │ 월간 캘린더, Excel 다운로드 │
  ├────────────────────┼───────────────┼─────────────────────────────┤
  │ 공사 마스터 스케줄 │ /construction │ Gantt Chart, 진행률         │
  ├────────────────────┼───────────────┼─────────────────────────────┤
  │ 메인테넌스         │ /maintenance  │ 달성률 차트, 완료처리       │
  ├────────────────────┼───────────────┼─────────────────────────────┤
  │ 연차관리           │ /leaves       │ 잔여연차 대시보드           │
  ├────────────────────┼───────────────┼─────────────────────────────┤
  │ 설비 개선          │ /improvements │ Pie Chart 현황              │
  ├────────────────────┼───────────────┼─────────────────────────────┤
  │ 수리관리대장       │ /repairs      │ 수리 통계 대시보드          │
  └────────────────────┴───────────────┴─────────────────────────────┘