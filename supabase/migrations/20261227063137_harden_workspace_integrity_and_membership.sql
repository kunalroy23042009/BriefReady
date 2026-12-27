create or replace function private.is_project_owner(target_project uuid)
returns boolean language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.projects p where p.id=target_project and p.owner_id=(select auth.uid())); $$;
revoke all on function private.is_project_owner(uuid) from public;
grant execute on function private.is_project_owner(uuid) to authenticated;

create unique index client_requests_id_project_uidx on public.client_requests(id,project_id);
create unique index briefs_id_project_uidx on public.briefs(id,project_id);
create unique index clarification_questions_id_project_uidx on public.clarification_questions(id,project_id);
create unique index scope_approvals_id_project_uidx on public.scope_approvals(id,project_id);

alter table public.analyses add constraint analyses_request_same_project_fk foreign key(request_id,project_id) references public.client_requests(id,project_id) on delete cascade;
alter table public.briefs add constraint briefs_request_same_project_fk foreign key(request_id,project_id) references public.client_requests(id,project_id) on delete set null(request_id);
alter table public.brief_versions add constraint versions_brief_same_project_fk foreign key(brief_id,project_id) references public.briefs(id,project_id) on delete cascade;
alter table public.clarification_questions add constraint questions_brief_same_project_fk foreign key(brief_id,project_id) references public.briefs(id,project_id) on delete set null(brief_id);
alter table public.clarification_answers add constraint answers_question_same_project_fk foreign key(question_id,project_id) references public.clarification_questions(id,project_id) on delete cascade;
alter table public.project_tasks add constraint tasks_brief_same_project_fk foreign key(brief_id,project_id) references public.briefs(id,project_id) on delete set null(brief_id);
alter table public.scope_approvals add constraint approvals_brief_same_project_fk foreign key(brief_id,project_id) references public.briefs(id,project_id) on delete cascade;
alter table public.scope_comparisons add constraint comparisons_approval_same_project_fk foreign key(approval_id,project_id) references public.scope_approvals(id,project_id) on delete set null(approval_id);
alter table public.scope_comparisons add constraint comparisons_request_same_project_fk foreign key(new_request_id,project_id) references public.client_requests(id,project_id) on delete set null(new_request_id);

drop policy members_insert_admin on public.project_members;
drop policy members_update_admin on public.project_members;
drop policy members_delete_admin on public.project_members;
create policy members_insert_owner on public.project_members for insert to authenticated with check(private.is_project_owner(project_id) and invited_by=(select auth.uid()));
create policy members_delete_owner on public.project_members for delete to authenticated using(private.is_project_owner(project_id) and user_id<>(select auth.uid()));
revoke update on public.project_members from authenticated;
