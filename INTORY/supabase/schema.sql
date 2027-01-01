-- INTORY base schema. Run once in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique,
  full_name text,
  role text not null default 'student' check (role in ('student','teacher','admin')),
  roll_number text,
  class_name text,
  division text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles(id,email,full_name)
  values(new.id,new.email,coalesce(new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'name',''))
  on conflict(id) do update set email=excluded.email;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject text,
  description text,
  instructions text,
  duration_minutes integer not null default 60 check(duration_minutes > 0),
  total_marks numeric not null default 0,
  passing_marks numeric default 0,
  negative_marking boolean not null default false,
  randomize_questions boolean not null default false,
  attempt_limit integer not null default 1,
  access_code_hash text,
  scheduled_at timestamptz,
  closes_at timestamptz,
  status text not null default 'draft' check(status in ('draft','scheduled','published','active','completed','archived','cancelled')),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles(id),
  exam_id uuid references public.exams(id) on delete cascade,
  question_type text not null check(question_type in ('mcq','multiple_correct','descriptive','true_false','fill_blank','image_based')),
  body text not null,
  image_url text,
  options jsonb not null default '[]'::jsonb,
  answer_key jsonb,
  marks numeric not null default 1,
  negative_marks numeric not null default 0,
  subject text,
  unit text,
  difficulty text,
  explanation text,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.exam_assignments (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  assigned_at timestamptz not null default now(),
  unique(exam_id,student_id)
);

create table if not exists public.exam_sessions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'waiting' check(status in ('invited','joined','waiting','active','paused','submitted','disconnected','cancelled')),
  started_at timestamptz,
  submitted_at timestamptz,
  last_seen_at timestamptz,
  ends_at timestamptz,
  attempt_number integer not null default 1,
  created_at timestamptz not null default now(),
  unique(exam_id,student_id,attempt_number)
);

create table if not exists public.answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.exam_sessions(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  answer jsonb,
  is_marked_for_review boolean not null default false,
  saved_at timestamptz not null default now(),
  unique(session_id,question_id)
);

create table if not exists public.violations (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.exam_sessions(id) on delete cascade,
  event_type text not null,
  details jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now(),
  reviewed_by uuid references public.profiles(id),
  review_note text,
  resolution text
);

create table if not exists public.teacher_actions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.exam_sessions(id) on delete cascade,
  teacher_id uuid not null references public.profiles(id),
  action text not null,
  reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.results (
  id uuid primary key default gen_random_uuid(),
  session_id uuid unique not null references public.exam_sessions(id) on delete cascade,
  exam_id uuid not null references public.exams(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  marks numeric not null default 0,
  total_marks numeric not null default 0,
  percentage numeric not null default 0,
  status text not null default 'pending' check(status in ('pending','awaiting_descriptive','published','recheck_requested')),
  teacher_remarks text,
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles(id),
  title text not null,
  body text not null,
  audience text not null default 'all',
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  action text not null,
  entity_type text,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_exams_status on public.exams(status);
create index if not exists idx_assignments_student on public.exam_assignments(student_id);
create index if not exists idx_sessions_exam_status on public.exam_sessions(exam_id,status);
create index if not exists idx_answers_session on public.answers(session_id);
create index if not exists idx_violations_session on public.violations(session_id);
