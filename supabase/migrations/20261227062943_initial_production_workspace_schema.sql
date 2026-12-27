create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text, avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete restrict,
  name text not null check (char_length(trim(name)) between 1 and 160),
  client_name text, description text,
  status text not null default 'active' check (status in ('active','on_hold','completed','archived')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.project_members (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'editor' check (role in ('owner','admin','editor','viewer','client')),
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key(project_id,user_id)
);
create table public.client_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,
  title text not null default 'Initial client request' check (char_length(title) between 1 and 200),
  source_text text not null check (char_length(source_text) between 12 and 12000),
  source_type text not null default 'pasted_text' check (source_type in ('pasted_text','document','audio','manual')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.analyses (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  request_id uuid not null references public.client_requests(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,
  analyzer_version text, result jsonb not null,
  created_at timestamptz not null default now()
);
create table public.briefs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  request_id uuid references public.client_requests(id) on delete set null,
  created_by uuid not null references auth.users(id) on delete restrict,
  title text not null default 'Project brief' check (char_length(title) between 1 and 200),
  content text not null,
  status text not null default 'draft' check (status in ('draft','in_review','approved','superseded','archived')),
  current_version integer not null default 1 check (current_version > 0),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.brief_versions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  brief_id uuid not null references public.briefs(id) on delete cascade,
  version_number integer not null check (version_number > 0),
  content text not null, change_note text,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique(brief_id,version_number)
);
create table public.clarification_questions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  brief_id uuid references public.briefs(id) on delete set null,
  question text not null check (char_length(question) between 1 and 2000),
  priority text not null default 'medium' check (priority in ('low','medium','high','critical')),
  reason text,
  status text not null default 'open' check (status in ('open','answered','dismissed')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.clarification_answers (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  question_id uuid not null references public.clarification_questions(id) on delete cascade,
  answer text not null check (char_length(answer) between 1 and 12000),
  answered_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);
create table public.project_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  brief_id uuid references public.briefs(id) on delete set null,
  title text not null check (char_length(title) between 1 and 500),
  status text not null default 'todo' check (status in ('todo','in_progress','blocked','done','cancelled')),
  source_evidence text,
  acceptance_criteria jsonb not null default '[]'::jsonb check (jsonb_typeof(acceptance_criteria)='array'),
  position integer not null default 0,
  assigned_to uuid references auth.users(id) on delete set null,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.scope_approvals (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  brief_id uuid not null references public.briefs(id) on delete cascade,
  version_number integer not null,
  approved_by uuid not null references auth.users(id) on delete restrict,
  approval_note text,
  approved_at timestamptz not null default now()
);
create table public.scope_comparisons (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  approval_id uuid references public.scope_approvals(id) on delete set null,
  new_request_id uuid references public.client_requests(id) on delete set null,
  created_by uuid not null references auth.users(id) on delete restrict,
  result jsonb not null,
  created_at timestamptz not null default now()
);
create table public.audit_events (
  id bigint generated always as identity primary key,
  project_id uuid not null references public.projects(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null check (char_length(action) between 1 and 120),
  entity_type text not null check (char_length(entity_type) between 1 and 80),
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index project_members_user_idx on public.project_members(user_id,project_id);
create index client_requests_project_created_idx on public.client_requests(project_id,created_at desc);
create index analyses_project_created_idx on public.analyses(project_id,created_at desc);
create index briefs_project_updated_idx on public.briefs(project_id,updated_at desc);
create index brief_versions_brief_version_idx on public.brief_versions(brief_id,version_number desc);
create index questions_project_status_idx on public.clarification_questions(project_id,status,priority);
create index answers_question_created_idx on public.clarification_answers(question_id,created_at desc);
create index tasks_project_status_idx on public.project_tasks(project_id,status,position);
create index approvals_project_created_idx on public.scope_approvals(project_id,approved_at desc);
create index comparisons_project_created_idx on public.scope_comparisons(project_id,created_at desc);
create index audit_events_project_created_idx on public.audit_events(project_id,created_at desc);

create or replace function private.is_project_member(target_project uuid)
returns boolean language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.project_members pm where pm.project_id=target_project and pm.user_id=(select auth.uid())); $$;
create or replace function private.can_edit_project(target_project uuid)
returns boolean language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.project_members pm where pm.project_id=target_project and pm.user_id=(select auth.uid()) and pm.role in ('owner','admin','editor')); $$;
create or replace function private.can_admin_project(target_project uuid)
returns boolean language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.project_members pm where pm.project_id=target_project and pm.user_id=(select auth.uid()) and pm.role in ('owner','admin')); $$;
revoke all on function private.is_project_member(uuid) from public;
revoke all on function private.can_edit_project(uuid) from public;
revoke all on function private.can_admin_project(uuid) from public;
grant execute on function private.is_project_member(uuid) to authenticated;
grant execute on function private.can_edit_project(uuid) to authenticated;
grant execute on function private.can_admin_project(uuid) to authenticated;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=''
as $$ begin
 insert into public.profiles(id,display_name)
 values(new.id,coalesce(new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'name'))
 on conflict(id) do nothing;
 return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

create or replace function public.add_project_owner()
returns trigger language plpgsql security definer set search_path=''
as $$ begin
 insert into public.project_members(project_id,user_id,role,invited_by)
 values(new.id,new.owner_id,'owner',new.owner_id)
 on conflict(project_id,user_id) do nothing;
 return new;
end; $$;
create trigger on_project_created_add_owner after insert on public.projects for each row execute procedure public.add_project_owner();

do $$ declare t text; begin
 foreach t in array array['profiles','projects','project_members','client_requests','analyses','briefs','brief_versions','clarification_questions','clarification_answers','project_tasks','scope_approvals','scope_comparisons','audit_events']
 loop execute format('alter table public.%I enable row level security',t); end loop;
end $$;

create policy profiles_select_self on public.profiles for select to authenticated using(id=(select auth.uid()));
create policy profiles_insert_self on public.profiles for insert to authenticated with check(id=(select auth.uid()));
create policy profiles_update_self on public.profiles for update to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()));
create policy projects_select_member on public.projects for select to authenticated using(private.is_project_member(id));
create policy projects_insert_owner on public.projects for insert to authenticated with check(owner_id=(select auth.uid()));
create policy projects_update_admin on public.projects for update to authenticated using(private.can_admin_project(id)) with check(private.can_admin_project(id));
create policy projects_delete_owner on public.projects for delete to authenticated using(owner_id=(select auth.uid()));
create policy members_select_project on public.project_members for select to authenticated using(private.is_project_member(project_id));
create policy members_insert_admin on public.project_members for insert to authenticated with check(private.can_admin_project(project_id));
create policy members_update_admin on public.project_members for update to authenticated using(private.can_admin_project(project_id)) with check(private.can_admin_project(project_id));
create policy members_delete_admin on public.project_members for delete to authenticated using(private.can_admin_project(project_id));
create policy requests_select_member on public.client_requests for select to authenticated using(private.is_project_member(project_id));
create policy requests_insert_editor on public.client_requests for insert to authenticated with check(created_by=(select auth.uid()) and private.can_edit_project(project_id));
create policy requests_update_editor on public.client_requests for update to authenticated using(private.can_edit_project(project_id)) with check(private.can_edit_project(project_id));
create policy requests_delete_admin on public.client_requests for delete to authenticated using(private.can_admin_project(project_id));
create policy analyses_select_member on public.analyses for select to authenticated using(private.is_project_member(project_id));
create policy analyses_insert_editor on public.analyses for insert to authenticated with check(created_by=(select auth.uid()) and private.can_edit_project(project_id));
create policy briefs_select_member on public.briefs for select to authenticated using(private.is_project_member(project_id));
create policy briefs_insert_editor on public.briefs for insert to authenticated with check(created_by=(select auth.uid()) and private.can_edit_project(project_id));
create policy briefs_update_editor on public.briefs for update to authenticated using(private.can_edit_project(project_id)) with check(private.can_edit_project(project_id));
create policy briefs_delete_admin on public.briefs for delete to authenticated using(private.can_admin_project(project_id));
create policy versions_select_member on public.brief_versions for select to authenticated using(private.is_project_member(project_id));
create policy versions_insert_editor on public.brief_versions for insert to authenticated with check(created_by=(select auth.uid()) and private.can_edit_project(project_id));
create policy questions_select_member on public.clarification_questions for select to authenticated using(private.is_project_member(project_id));
create policy questions_insert_editor on public.clarification_questions for insert to authenticated with check(created_by=(select auth.uid()) and private.can_edit_project(project_id));
create policy questions_update_editor on public.clarification_questions for update to authenticated using(private.can_edit_project(project_id)) with check(private.can_edit_project(project_id));
create policy questions_delete_admin on public.clarification_questions for delete to authenticated using(private.can_admin_project(project_id));
create policy answers_select_member on public.clarification_answers for select to authenticated using(private.is_project_member(project_id));
create policy answers_insert_editor on public.clarification_answers for insert to authenticated with check(answered_by=(select auth.uid()) and private.can_edit_project(project_id));
create policy tasks_select_member on public.project_tasks for select to authenticated using(private.is_project_member(project_id));
create policy tasks_insert_editor on public.project_tasks for insert to authenticated with check(created_by=(select auth.uid()) and private.can_edit_project(project_id));
create policy tasks_update_editor on public.project_tasks for update to authenticated using(private.can_edit_project(project_id)) with check(private.can_edit_project(project_id));
create policy tasks_delete_admin on public.project_tasks for delete to authenticated using(private.can_admin_project(project_id));
create policy approvals_select_member on public.scope_approvals for select to authenticated using(private.is_project_member(project_id));
create policy approvals_insert_editor on public.scope_approvals for insert to authenticated with check(approved_by=(select auth.uid()) and private.can_edit_project(project_id));
create policy comparisons_select_member on public.scope_comparisons for select to authenticated using(private.is_project_member(project_id));
create policy comparisons_insert_editor on public.scope_comparisons for insert to authenticated with check(created_by=(select auth.uid()) and private.can_edit_project(project_id));
create policy audit_select_admin on public.audit_events for select to authenticated using(private.can_admin_project(project_id));
create policy audit_insert_member on public.audit_events for insert to authenticated with check(actor_id=(select auth.uid()) and private.is_project_member(project_id));

grant select,insert,update on public.profiles to authenticated;
grant select,insert,update,delete on public.projects to authenticated;
grant select,insert,update,delete on public.project_members to authenticated;
grant select,insert,update,delete on public.client_requests to authenticated;
grant select,insert on public.analyses to authenticated;
grant select,insert,update,delete on public.briefs to authenticated;
grant select,insert on public.brief_versions to authenticated;
grant select,insert,update,delete on public.clarification_questions to authenticated;
grant select,insert on public.clarification_answers to authenticated;
grant select,insert,update,delete on public.project_tasks to authenticated;
grant select,insert on public.scope_approvals to authenticated;
grant select,insert on public.scope_comparisons to authenticated;
grant select,insert on public.audit_events to authenticated;
grant usage,select on all sequences in schema public to authenticated;
