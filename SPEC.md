# RESONAC 평택공장 생산기술 통합 포털 SPEC

## 1. 목적 및 배경

본 포털은 RESONAC 평택공장 생산기술부의 **지식(A) + 성과(B) + 실행(C)** 데이터를 통합 관리하는 내부 전용 시스템이다.

목표는 다음과 같다.

* 자료 검색 시간 단축 및 표준화
* 설비·공사·유지보전 이력의 데이터 자산화
* 연간/월간 성과를 수치와 시각자료로 즉시 확인
* 감사, 인수인계, 보고 대응력 강화

---

## 2. 사용자 및 권한 설계

### 2.1 사용자 그룹

* Admin (시스템 관리자)
* 생산기술부 (작성/수정/승인)
* 생산부 (열람)
* 품질보증부 (열람/일부 승인)

### 2.2 인증

* 사내 계정 기반 로그인
* 역할(Role) 기반 접근 제어(RBAC)

---

## 3. 전체 화면 구조

### 3.1 로그인 화면

* ID / Password 입력
* 사내망/VPN 접근 제한

### 3.2 홈(포털) 화면

* 좌측: 메인 메뉴

  * 공용
  * 생산부 (추후)
  * **생산기술부**
  * 품질보증부 (추후)
* 우측 상단: 로그인 사용자 정보(이름/부서/권한)
* 중앙: 각 메뉴별 요약 카드(Dashboard)

메뉴 Hover 시 하위 메뉴 노출

---

## 4. 생산기술부 메뉴 상세

### 4.1 생산기술 메뉴얼

**기능**

* 게시판 형태
* 대항목 / 중항목 분류
* 파일 첨부 (PDF, MS Office)
* 문서 미리보기(PDF/Office Viewer)
* 검색 및 태그

**데이터 필드 예시**

* 대항목 / 중항목
* 제목 / 작성자 / 작성일
* 버전 / 첨부파일

---

### 4.2 장치 및 건축 도면

**기능**

* 게시판 형태
* 대항목 / 중항목 분류
* 파일 첨부 (PDF, CAD)
* PDF 미리보기 / CAD 썸네일

---

### 4.3 전체 스케줄

**기능**

* 연간 / 월간 캘린더
* 공사 / 메인테넌스 / 연차 데이터 통합 표시
* Excel 다운로드

---

### 4.4 공사 마스터 스케줄

**기능**

* 월간 캘린더
* 하단 Gantt Chart 뷰

---

### 4.5 메인테넌스 마스터 스케줄

**기능**

* 월간 달성률 그래프
* 항목별 월간 일정 표
* 색상 규칙

  * 예정: 흰색
  * 완료: 빨간색
* 클릭으로 완료 처리 → 전체 스케줄 반영

---

### 4.6 연차사용관리 스케줄

**기능**

* 개인별 잔여 연차 대시보드
* 월간 캘린더
* 전체 스케줄 연동

---

### 4.7 설비 개조 · 개선 리스트

**Sub 홈 구성**

* 연간 개선 건수 Dashboard

**기능**

* 개선 목표 작성 (팝업 Form)
* 개선 리스트 Table
* Sorting / Filtering (연도, 위치, Line, 장치 등)
* Excel 다운로드

---

### 4.8 수리관리대장

**Sub 홈 구성**

* 연간 고장률 / 대응시간 Dashboard

**기능**

* 수리 내용 작성 (팝업 Form)
* Sorting / Filtering (Line, 설비, 담당자)
* Excel 다운로드

---

### 4.9 PWS 수질관리 데이터

* Excel 업로드 기반 (Phase 2)

### 4.10 분석 자료 데이터

* Excel 업로드 기반 (Phase 2)

---

## 5. 데이터베이스(3층) 설계 원칙

본 포털은 **1) 통합캘린더(Events)**, **2) 업무별 독립 테이블**, **3) 엑셀 업로드(원본 보관)** 를 동시에 만족하기 위해 아래 **3층 구조**로 설계한다.

### 5.1 Layer 0: RAW (엑셀/CSV 원본 보관)

* 업로드 파일 원본과 파싱 결과를 보관하여 **감사/재현성/오류추적**을 보장
* RAW는 운영 데이터의 Source of Truth가 아니라, **입력 원본 기록(증적)** 역할

권장 테이블

* raw_uploads(upload_id, dataset_type, file_name, storage_key, uploaded_by, uploaded_at, parse_status, error_msg)
* raw_rows(upload_id, row_no, row_json, hash, parsed_at, is_valid, error_msg)

### 5.2 Layer 1: NORMALIZED (업무별 정규화 테이블)

* 수리/개선/공사/정비/연차/문서를 각 도메인 테이블로 분리하여 **Sorting/Filtering/분석** 최적화
* 공통 Key(연도, Line, 설비, 담당자, 위치)를 통해 피벗 분석이 가능하도록 마스터를 선행 구축

필수 마스터

* users, departments, roles, user_roles
* sites, areas, lines, locations, equipments
* (선택) equipment_alias: 엑셀/현장 표기 흔들림 흡수

### 5.3 Layer 2: EVENT HUB (통합 이벤트 캘린더)

* 전체 스케줄 화면은 단일 events 테이블을 기반으로 표시
* events는 각 업무 테이블의 일정/기한/완료 상태를 **동기화**하여 유지

권장 테이블

* events(event_id, dept_id, event_type, title, start_dt, end_dt, all_day, status, owner_user_id, line_id, equip_id, area_id, ref_table, ref_id, source, updated_at)

### 5.4 동기화 규칙(핵심)

* 공사: construction_tasks 생성/수정 → events upsert
* 정비: maintenance_instances 생성/완료 → events upsert (완료 클릭으로 상태 변경)
* 연차: leave_requests 승인 → events 생성
* 개선/수리: due_date / fu_due_dt가 있는 경우 events 생성(선택)

### 5.5 DB/인증 결정사항(현재 확정)

* DBMS: **PostgreSQL 확정**
* 인증: **포털 자체 계정부터 시작**(향후 SSO/AD 연동 가능하도록 확장)
* 파일 저장소: 초기에는 로컬/임시 스토리지로 시작하되, 향후 **S3 호환 Object Storage로 이관 가능**하도록 storage_key 기반으로 설계

---

## 6. 기술 스택 (권장)

* Frontend: React / Next.js
* Backend: FastAPI
* DB: PostgreSQL
* File Storage: Object Storage(S3 호환)
* Auth: JWT + RBAC

---

## 7. 단계별 구축 로드맵

* Phase 1: 생산기술부 포털 구축
* Phase 2: Excel 데이터 자동화
* Phase 3: 생산부 / 품질보증부 확장

---

본 문서는 RESONAC 평택공장 생산기술 데이터 자산화를 위한 기준 SPEC으로 사용한다.
