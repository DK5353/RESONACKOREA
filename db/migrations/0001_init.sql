-- =========================
-- 0) 공통: 조직/권한/유저
-- =========================
create table departments (
  dept_id        bigserial primary key,
  name           text not null unique,
  created_at     timestamptz not null default now()
);

create table roles (
  role_id        bigserial primary key,
  name           text not null unique
);

create table users (
  user_id        bigserial primary key,
  emp_no         text unique,
  name           text not null,
  email          text unique,
  dept_id        bigint references departments(dept_id),
  password_hash  text not null,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now()
);

create table user_roles (
  user_id bigint not null references users(user_id) on delete cascade,
  role_id bigint not null references roles(role_id) on delete cascade,
  primary key (user_id, role_id)
);

-- =========================
-- 1) 마스터: 현장/라인/설비/위치
-- =========================
create table sites (
  site_id    bigserial primary key,
  name       text not null unique
);

create table areas (
  area_id    bigserial primary key,
  site_id    bigint not null references sites(site_id) on delete cascade,
  name       text not null,
  unique(site_id, name)
);

create table lines (
  line_id    bigserial primary key,
  site_id    bigint not null references sites(site_id) on delete cascade,
  name       text not null,
  unique(site_id, name)
);

create table locations (
  loc_id     bigserial primary key,
  site_id    bigint not null references sites(site_id) on delete cascade,
  name       text not null,
  unique(site_id, name)
);

create table equipments (
  equip_id     bigserial primary key,
  site_id      bigint not null references sites(site_id) on delete cascade,
  line_id      bigint references lines(line_id),
  area_id      bigint references areas(area_id),
  equip_code   text,
  equip_name   text not null,
  maker        text,
  model        text,
  criticality  int,
  in_service   boolean not null default true,
  memo         text,
  unique(site_id, equip_name)
);

-- 엑셀/현장 표기 흔들림 흡수(강추)
create table equipment_alias (
  alias_id   bigserial primary key,
  equip_id   bigint not null references equipments(equip_id) on delete cascade,
  alias_name text not null,
  unique(equip_id, alias_name),
  unique(alias_name)
);

-- =========================
-- 2) EVENT HUB: 통합 캘린더
-- =========================
create table events (
  event_id       bigserial primary key,
  dept_id        bigint references departments(dept_id),
  event_type     text not null,  -- construction/maintenance/leave/improvement_due/repair_fu/...
  title          text not null,
  start_dt       timestamptz not null,
  end_dt         timestamptz,
  all_day        boolean not null default false,
  status         text not null default 'planned', -- planned/done/canceled
  owner_user_id  bigint references users(user_id),
  line_id        bigint references lines(line_id),
  equip_id       bigint references equipments(equip_id),
  area_id        bigint references areas(area_id),
  ref_table      text,           -- 원본 테이블명
  ref_id         bigint,         -- 원본 PK
  source         text not null default 'system', -- system/excel_import/manual
  updated_at     timestamptz not null default now()
);

create index idx_events_start on events(start_dt);
create index idx_events_type  on events(event_type);
create index idx_events_ref   on events(ref_table, ref_id);

-- =========================
-- 3) 문서/도면 게시판(공통)
-- =========================
create table doc_categories (
  cat_id        bigserial primary key,
  dept_id       bigint references departments(dept_id),
  parent_cat_id bigint references doc_categories(cat_id),
  name          text not null,
  sort_order    int not null default 0,
  is_active     boolean not null default true,
  unique(dept_id, parent_cat_id, name)
);

create table docs (
  doc_id      bigserial primary key,
  dept_id     bigint references departments(dept_id),
  cat_id      bigint references doc_categories(cat_id),
  title       text not null,
  body        text,
  doc_type    text not null,       -- manual/drawing/etc
  status      text not null default 'published', -- draft/published/archived
  created_by  bigint references users(user_id),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table doc_files (
  file_id      bigserial primary key,
  doc_id       bigint not null references docs(doc_id) on delete cascade,
  version_no   int not null default 1,
  file_name    text not null,
  file_ext     text not null,
  file_size    bigint,
  storage_key  text not null,      -- 파일 위치(향후 스토리지 이관 대비)
  preview_key  text,               -- 미리보기 변환본(선택)
  uploaded_by  bigint references users(user_id),
  uploaded_at  timestamptz not null default now(),
  unique(doc_id, version_no)
);

create index idx_docs_cat on docs(cat_id, created_at desc);

-- =========================
-- 4) 정비(메인테넌스)
-- =========================
create table maintenance_items (
  mitem_id          bigserial primary key,
  equip_id          bigint not null references equipments(equip_id) on delete cascade,
  item_name         text not null,
  freq_type         text not null,  -- monthly/quarterly/...
  freq_value        int not null,   -- 예: 1 (월1회)
  standard_minutes  int,
  is_active         boolean not null default true,
  created_by        bigint references users(user_id),
  created_at        timestamptz not null default now()
);

create table maintenance_instances (
  minst_id    bigserial primary key,
  mitem_id    bigint not null references maintenance_items(mitem_id) on delete cascade,
  plan_date   date not null,
  done_date   date,
  status      text not null default 'planned', -- planned/done/skipped
  done_by     bigint references users(user_id),
  memo        text,
  created_at  timestamptz not null default now()
);

create index idx_minst_plan on maintenance_instances(plan_date, status);

-- =========================
-- 5) 공사(간트/캘린더)
-- =========================
create table construction_projects (
  cproj_id      bigserial primary key,
  title         text not null,
  dept_id       bigint references departments(dept_id),
  owner_user_id bigint references users(user_id),
  start_dt      date,
  end_dt        date,
  status        text not null default 'planned',
  budget_krw    bigint,
  memo          text
);

create table construction_tasks (
  ctask_id        bigserial primary key,
  cproj_id        bigint not null references construction_projects(cproj_id) on delete cascade,
  parent_task_id  bigint references construction_tasks(ctask_id),
  title           text not null,
  start_dt        date,
  end_dt          date,
  progress_pct    int not null default 0,
  status          text not null default 'planned',
  line_id         bigint references lines(line_id),
  equip_id        bigint references equipments(equip_id),
  assignee_user_id bigint references users(user_id),
  sort_order      int not null default 0
);

create index idx_ctask_dates on construction_tasks(start_dt, end_dt);

-- =========================
-- 6) 연차
-- =========================
create table leave_balances (
  user_id        bigint not null references users(user_id) on delete cascade,
  year           int not null,
  granted_days   numeric(5,2) not null default 0,
  carried_days   numeric(5,2) not null default 0,
  used_days      numeric(5,2) not null default 0,
  remaining_days numeric(5,2) not null default 0,
  updated_at     timestamptz not null default now(),
  primary key (user_id, year)
);

create table leave_requests (
  lreq_id     bigserial primary key,
  user_id     bigint not null references users(user_id) on delete cascade,
  leave_type  text not null, -- annual/sick/etc
  start_dt    date not null,
  end_dt      date not null,
  days        numeric(5,2) not null,
  status      text not null default 'requested', -- requested/approved/rejected/canceled
  reason      text,
  created_at  timestamptz not null default now()
);

create index idx_leave_dates on leave_requests(start_dt, end_dt, status);

-- =========================
-- 7) 개선
-- =========================
create table improvements (
  imp_id           bigserial primary key,
  year             int not null,
  location_id      bigint references locations(loc_id),
  line_id          bigint references lines(line_id),
  equip_id         bigint references equipments(equip_id),
  item_title       text not null,
  improvement_type text,  -- 말머리(비용/품질/안전/효율 등)
  status           text not null default 'planned', -- planned/in_progress/on_hold/done
  expected_effect  text,
  ccb_no           text,
  due_date         date,
  completed_dt     date,
  owner_user_id    bigint references users(user_id),
  amount_krw       bigint,
  memo             text,
  created_at       timestamptz not null default now()
);

create index idx_imp_pivot on improvements(year, status, line_id, equip_id);

-- =========================
-- 8) 수리관리대장
-- =========================
create table repairs (
  rpr_id          bigserial primary key,
  occurred_dt     timestamptz not null,
  line_id         bigint references lines(line_id),
  equip_id        bigint references equipments(equip_id),
  assy            text,
  symptom         text,
  stop_minutes    int,
  confirmed_issue text,
  cause_4m        text,
  action_plan     text,
  fu_needed       boolean not null default false,
  fu_due_dt       date,
  fu_owner_user_id bigint references users(user_id),
  temp_action     text,
  temp_done_dt    date,
  response_hours  numeric(8,2),
  repair_cost_krw bigint,
  reporter_user_id bigint references users(user_id),
  created_at      timestamptz not null default now()
);

create index idx_repairs_pivot on repairs(occurred_dt, line_id, equip_id);
