-- 주제 설계소 DB (PRD 11장, 12.2)
-- Supabase 대시보드 > SQL Editor > New query 에 전부 붙여 넣고 [Run]
-- 원칙: 이름·이메일·학번 열은 어디에도 없다.
--       모든 표에 RLS를 켜고 정책은 하나도 만들지 않는다 → 브라우저(anon 키)로는 아무것도 못 읽고 못 쓴다.
--       서버만 service_role(secret) 키로 접근한다.

create extension if not exists pgcrypto;

-- 학기
create table if not exists terms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  weeks int not null default 8 check (weeks between 1 and 20),
  is_current boolean not null default true,
  created_at timestamptz not null default now()
);

-- 수강반
create table if not exists classes (
  id uuid primary key default gen_random_uuid(),
  term_id uuid references terms(id) on delete cascade,
  name text not null,
  subject text not null check (subject in ('정보', '데이터과학')),
  join_code text not null unique,
  join_open boolean not null default true,
  gallery_enabled boolean not null default false,
  created_at timestamptz not null default now()
);

-- 학생: 수강반, 번호, 닉네임, 구글 식별값 해시만
create table if not exists students (
  id uuid primary key default gen_random_uuid(),
  google_hash text unique, -- 가입 초기화하면 비워진다 (null)
  class_id uuid not null references classes(id) on delete cascade,
  number int not null check (number between 1 and 40),
  nickname text not null,
  consented_at timestamptz,
  created_at timestamptz not null default now(),
  unique (class_id, number)
);

create table if not exists interests (
  student_id uuid primary key references students(id) on delete cascade,
  fields text[] not null default '{}',
  outputs text[] not null default '{}',
  level text check (level in ('엑셀', '기초', '심화')),
  updated_at timestamptz not null default now()
);

-- 1·2단계에서는 data/topic_bank.csv 파일을 쓴다. 3단계(T-06)부터 이 표를 쓴다.
create table if not exists topic_bank (
  id text primary key,
  title text not null,
  subject text not null check (subject in ('정보', '데이터과학', '공통')),
  fields text[] not null default '{}',
  outputs text[] not null default '{}',
  level text not null check (level in ('엑셀', '기초', '심화')),
  sample_question text,
  data_sources text,
  is_hidden boolean not null default false
);

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null unique references students(id) on delete cascade,
  topic_id text,
  title text not null default '',
  question text not null default '',
  motivation text not null default '',
  data_source text not null default '',
  data_url text not null default '',
  data_columns text not null default '',
  method text not null default '',
  tools text not null default '',
  output_desc text not null default '',
  weekly_plan text[] not null default '{}',
  ai_used_steps text[] not null default '{}',
  status text not null default 'not_started'
    check (status in ('not_started', 'drafting', 'submitted', 'revision_requested', 'in_progress', 'completed')),
  status_before_revision text, -- 보완요청 전 상태 (재제출 때 돌아갈 곳)
  progress int not null default 0,
  is_public boolean not null default false,
  checklist_score int,
  checklist_result text check (checklist_result in ('green', 'yellow', 'red')),
  checklist_stale boolean not null default false,
  submitted_at timestamptz,
  updated_at timestamptz not null default now(),
  -- 화면 이어 하기용 (PRD 11장에 추가)
  question_hint text not null default '',
  wizard_done text[] not null default '{}',
  committed jsonb not null default '{}',
  rec_seed int not null default 0,
  rec_page int not null default 0,
  last_path text not null default '/home',
  need_help boolean not null default false -- 추천이 3개 미만 등 🙋
);

create table if not exists checklist_answers (
  project_id uuid not null references projects(id) on delete cascade,
  item_code text not null,
  answer text not null check (answer in ('yes', 'unsure', 'no')),
  primary key (project_id, item_code)
);

create table if not exists revisions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  field text not null,
  old_value text not null default '',
  new_value text not null default '',
  reason text not null check (reason in ('step', 'submit', 'resubmit')),
  created_at timestamptz not null default now()
);

create table if not exists teacher_comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  comment text not null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- 2단계에서 쓸 표 (미리 만들어 둠)
create table if not exists feedbacks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  author_id uuid references students(id) on delete set null,
  good text not null default '',
  question text not null default '',
  suggestion text not null default '',
  is_hidden boolean not null default false,
  reported boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists likes (
  project_id uuid not null references projects(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  primary key (project_id, student_id)
);

create table if not exists progress_logs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  log_date date not null default current_date,
  did text not null default '',
  difficulty text not null default '',
  next text not null default '',
  need_help boolean not null default false
);

create table if not exists final_submissions (
  project_id uuid primary key references projects(id) on delete cascade,
  links text[] not null default '{}',
  reflect_change text not null default '',
  reflect_learned text not null default '',
  reflect_next text not null default ''
);

create table if not exists badges (
  student_id uuid not null references students(id) on delete cascade,
  badge_code text not null,
  earned_at timestamptz not null default now(),
  primary key (student_id, badge_code)
);

create table if not exists showcases (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject text not null,
  fields text[] not null default '{}',
  output text not null,
  summary text,
  question text,
  data_source text
);

create table if not exists settings (
  key text primary key,
  value jsonb
);

-- RLS 켜기 (정책은 만들지 않는다)
alter table terms enable row level security;
alter table classes enable row level security;
alter table students enable row level security;
alter table interests enable row level security;
alter table topic_bank enable row level security;
alter table projects enable row level security;
alter table checklist_answers enable row level security;
alter table revisions enable row level security;
alter table teacher_comments enable row level security;
alter table feedbacks enable row level security;
alter table likes enable row level security;
alter table progress_logs enable row level security;
alter table final_submissions enable row level security;
alter table badges enable row level security;
alter table showcases enable row level security;
alter table settings enable row level security;

-- 브라우저용 역할(anon, authenticated)의 권한도 거둔다 (이중 잠금)
revoke all on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;

-- 첫 학기
insert into terms (name, weeks) select '첫 학기', 8 where not exists (select 1 from terms);
