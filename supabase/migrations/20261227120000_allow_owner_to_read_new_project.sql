alter policy projects_select_member on public.projects
using (owner_id = (select auth.uid()) or private.is_project_member(id));
