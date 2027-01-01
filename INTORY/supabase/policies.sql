-- INTORY starter RLS. Review and extend before production.
alter table public.profiles enable row level security;
alter table public.exams enable row level security;
alter table public.questions enable row level security;
alter table public.exam_assignments enable row level security;
alter table public.exam_sessions enable row level security;
alter table public.answers enable row level security;
alter table public.violations enable row level security;
alter table public.teacher_actions enable row level security;
alter table public.results enable row level security;
alter table public.announcements enable row level security;
alter table public.audit_logs enable row level security;

create or replace function public.is_teacher()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('teacher','admin')); $$;

drop policy if exists "profile read own or teacher" on public.profiles;
create policy "profile read own or teacher" on public.profiles for select using(id=auth.uid() or public.is_teacher());
drop policy if exists "profile update own limited" on public.profiles;
create policy "profile update own limited" on public.profiles for update using(id=auth.uid()) with check(id=auth.uid());

drop policy if exists "exams teacher manage" on public.exams;
create policy "exams teacher manage" on public.exams for all using(public.is_teacher()) with check(public.is_teacher());
drop policy if exists "students read assigned published exams" on public.exams;
create policy "students read assigned published exams" on public.exams for select using(status in ('published','active','completed') and exists(select 1 from public.exam_assignments a where a.exam_id=id and a.student_id=auth.uid()));

drop policy if exists "questions teacher manage" on public.questions;
create policy "questions teacher manage" on public.questions for all using(public.is_teacher()) with check(public.is_teacher());
-- Students must not SELECT question rows directly because answer_key is in the same row.
-- Secure question delivery should be implemented through a server-side RPC that omits answer_key.

drop policy if exists "assignments teacher manage" on public.exam_assignments;
create policy "assignments teacher manage" on public.exam_assignments for all using(public.is_teacher()) with check(public.is_teacher());
drop policy if exists "student read own assignments" on public.exam_assignments;
create policy "student read own assignments" on public.exam_assignments for select using(student_id=auth.uid());

drop policy if exists "sessions teacher read manage" on public.exam_sessions;
create policy "sessions teacher read manage" on public.exam_sessions for all using(public.is_teacher()) with check(public.is_teacher());
drop policy if exists "student read own sessions" on public.exam_sessions;
create policy "student read own sessions" on public.exam_sessions for select using(student_id=auth.uid());
-- Student session creation/status changes should be moved to validated server-side RPCs for production.

drop policy if exists "answers student read own" on public.answers;
create policy "answers student read own" on public.answers for select using(exists(select 1 from public.exam_sessions s where s.id=session_id and s.student_id=auth.uid()));
drop policy if exists "answers teacher read" on public.answers;
create policy "answers teacher read" on public.answers for select using(public.is_teacher());
-- Writes should use a validated server-side RPC to prevent changing submitted attempts.

drop policy if exists "violations teacher manage" on public.violations;
create policy "violations teacher manage" on public.violations for all using(public.is_teacher()) with check(public.is_teacher());
drop policy if exists "student read own violations" on public.violations;
create policy "student read own violations" on public.violations for select using(exists(select 1 from public.exam_sessions s where s.id=session_id and s.student_id=auth.uid()));

drop policy if exists "teacher actions teacher manage" on public.teacher_actions;
create policy "teacher actions teacher manage" on public.teacher_actions for all using(public.is_teacher()) with check(public.is_teacher());

drop policy if exists "results teacher manage" on public.results;
create policy "results teacher manage" on public.results for all using(public.is_teacher()) with check(public.is_teacher());
drop policy if exists "student read own published results" on public.results;
create policy "student read own published results" on public.results for select using(student_id=auth.uid() and status='published');

drop policy if exists "announcements teacher manage" on public.announcements;
create policy "announcements teacher manage" on public.announcements for all using(public.is_teacher()) with check(public.is_teacher());
drop policy if exists "announcements authenticated read" on public.announcements;
create policy "announcements authenticated read" on public.announcements for select using(auth.uid() is not null);

drop policy if exists "audit teacher read" on public.audit_logs;
create policy "audit teacher read" on public.audit_logs for select using(public.is_teacher());
drop policy if exists "audit teacher insert" on public.audit_logs;
create policy "audit teacher insert" on public.audit_logs for insert with check(public.is_teacher());
