# RESONAC 평택공장 통합 포털

> 생산기술부 지식+성과+실행 데이터 통합 관리 시스템

---

## 기술 스택

- **Frontend**: React 19, TypeScript, Vite 7, TailwindCSS v4, Recharts, date-fns
- **Backend**: Python 3.12, FastAPI, SQLAlchemy 2.0 (async), Alembic
- **Database**: SQLite (개발), PostgreSQL (운영 전환 가능)
- **인증**: JWT (Access + Refresh Token)

---

## Quick Start

### 1. 환경 설치

```bash
bash scripts/install.sh
```

### 2. 개발 서버 실행

```bash
bash scripts/dev.sh
```

- http://localhost:3000 (Frontend)
- http://localhost:8000/docs (API 문서)

### 3. 테스트

```bash
bash scripts/test.sh
```

---

## 주요 기능 (Phase 1)

| # | 메뉴 | 경로 | 설명 |
|---|------|------|------|
| 4.1 | 생산기술 매뉴얼 | `/manuals` | 문서 CRUD, 파일 첨부, 카테고리 |
| 4.2 | 장치/건축 도면 | `/drawings` | 도면 CRUD, 파일 첨부, 카테고리 |
| 4.3 | 전체 스케줄 | `/schedules` | 월간 캘린더, Excel 다운로드 |
| 4.4 | 공사 마스터 스케줄 | `/construction` | Gantt Chart, 진행률 관리 |
| 4.5 | 메인테넌스 | `/maintenance` | 달성률 차트, 완료처리 |
| 4.6 | 연차관리 | `/leaves` | 잔여연차 대시보드 |
| 4.7 | 설비 개선 | `/improvements` | 개선 현황 Pie Chart |
| 4.8 | 수리관리대장 | `/repairs` | 수리 통계 대시보드 |

---

## 프로젝트 구조

```
RESONAC KOREA/
├── frontend/              # React + Vite + TailwindCSS
│   ├── src/
│   │   ├── api/           # API 클라이언트 (Axios)
│   │   ├── components/    # 공통 컴포넌트 (Layout, Toast, Pagination)
│   │   ├── pages/         # 페이지 컴포넌트
│   │   ├── stores/        # 상태 관리 (Auth Context)
│   │   └── types/         # TypeScript 타입
│   └── package.json
│
├── backend/               # FastAPI + SQLAlchemy
│   ├── app/
│   │   ├── api/           # API 라우터
│   │   ├── core/          # 설정, 보안, RBAC
│   │   ├── models/        # DB 모델
│   │   ├── schemas/       # Pydantic 스키마
│   │   ├── services/      # Excel 내보내기 등
│   │   └── storage/       # 로컬 파일 저장
│   ├── alembic/           # DB 마이그레이션
│   ├── tests/             # pytest 테스트
│   └── requirements.txt
│
├── scripts/               # 실행 스크립트
├── VERSION                # 0.1.0
└── README.md
```

---

## API 엔드포인트

| Prefix | 설명 |
|--------|------|
| `POST /api/v1/auth/*` | 회원가입, 로그인, 토큰 갱신 |
| `GET/POST /api/v1/documents` | 문서 CRUD |
| `GET/POST /api/v1/categories` | 카테고리 관리 |
| `POST /api/v1/documents/{id}/attachments` | 파일 업로드 |
| `GET/POST /api/v1/schedules` | 스케줄 CRUD + Excel 내보내기 |
| `GET/POST /api/v1/construction` | 공사 스케줄 |
| `GET/POST /api/v1/maintenance` | 메인테넌스 + 달성률 |
| `GET/POST /api/v1/leaves` | 연차 관리 + 잔여일수 |
| `GET/POST /api/v1/improvements` | 설비 개선 + 대시보드 |
| `GET/POST /api/v1/repairs` | 수리관리 + 대시보드 |

전체 API 문서: http://localhost:8000/docs

---

## 라이선스

내부 사용 전용
