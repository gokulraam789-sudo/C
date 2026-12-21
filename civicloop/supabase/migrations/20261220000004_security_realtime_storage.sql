-- =====================================================================
-- CivicLoop database, part 4 of 4: Row Level Security, permissions, Realtime, Storage
-- =====================================================================
-- Rule of thumb used here: logged-in users may READ what their role allows.
-- Nobody changes complaints directly from the browser. All changes go through the Express server
-- (which uses the service-role key and bypasses these rules after checking permissions itself).

-- ---------- Turn Row Level Security on for every table ----------
alter table public.departments              enable row level security;
alter table public.settings                 enable row level security;
alter table public.profiles                 enable row level security;
alter table public.complaints               enable row level security;
alter table public.complaint_images         enable row level security;
alter table public.complaint_supports       enable row level security;
alter table public.complaint_updates        enable row level security;
alter table public.complaint_status_history enable row level security;
alter table public.resolution_verifications enable row level security;
alter table public.notifications            enable row level security;
alter table public.fake_reports             enable row level security;
alter table public.account_creation_log     enable row level security;

-- ---------- profiles ----------
create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.current_user_role() = 'admin');
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid() and public.current_user_role() is not null)
  with check (id = auth.uid());

-- ---------- departments ----------
create policy departments_read on public.departments for select to authenticated
  using (public.current_user_role() = 'admin' or id = public.current_department_id());

-- ---------- settings ----------
create policy settings_read on public.settings for select to authenticated
  using (public.current_user_role() is not null);

-- ---------- complaints ----------
-- Admin: everything (including complaints confirmed fake).
-- Citizen: their own complaints.  Department: complaints assigned to it.  Fake complaints are hidden from both.
create policy complaints_read on public.complaints for select to authenticated
  using (
    public.current_user_role() = 'admin'
    or (public.current_user_role() is not null and not is_fake
        and (citizen_id = auth.uid() or department_id = public.current_department_id()))
  );

-- ---------- Everything that belongs to a complaint follows the complaint's own rule ----------
create policy complaint_images_read on public.complaint_images for select to authenticated
  using (exists (select 1 from public.complaints c where c.id = complaint_id));
create policy complaint_updates_read on public.complaint_updates for select to authenticated
  using (exists (select 1 from public.complaints c where c.id = complaint_id));
create policy complaint_history_read on public.complaint_status_history for select to authenticated
  using (exists (select 1 from public.complaints c where c.id = complaint_id));
create policy verifications_read on public.resolution_verifications for select to authenticated
  using (exists (select 1 from public.complaints c where c.id = complaint_id));

-- ---------- supports: a citizen sees their own ----------
create policy supports_read on public.complaint_supports for select to authenticated
  using ((user_id = auth.uid() and public.current_user_role() is not null) or public.current_user_role() = 'admin');

-- ---------- notifications: only your own ----------
create policy notifications_read on public.notifications for select to authenticated
  using (user_id = auth.uid() and public.current_user_role() is not null);
create policy notifications_mark_read on public.notifications for update to authenticated
  using (user_id = auth.uid() and public.current_user_role() is not null)
  with check (user_id = auth.uid());

-- ---------- fake reports: admin sees all, a department sees its own ----------
create policy fake_reports_read on public.fake_reports for select to authenticated
  using (public.current_user_role() = 'admin' or department_id = public.current_department_id());

-- ---------- account history: admins only ----------
create policy account_log_read on public.account_creation_log for select to authenticated
  using (public.current_user_role() = 'admin');

-- ---------- Permissions (GRANT): start from nothing, then give back only what is needed ----------
revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant usage on schema public to anon, authenticated;

grant select on
  public.profiles, public.departments, public.settings, public.complaints, public.complaint_images,
  public.complaint_supports, public.complaint_updates, public.complaint_status_history,
  public.resolution_verifications, public.notifications, public.fake_reports, public.account_creation_log
  to authenticated;

-- Column-level permissions: a user may only change their own name/mobile, and only mark notifications as read.
-- Role, department and active status can NOT be changed from the browser.
grant update (name, mobile) on public.profiles      to authenticated;
grant update (read)         on public.notifications to authenticated;

-- Public-safe views: anyone, even without logging in.
grant select on public.public_departments, public.public_complaints to anon, authenticated;

grant execute on function public.current_user_role(), public.current_department_id()                  to authenticated;
grant execute on function public.nearby_complaints(double precision, double precision, uuid, integer, boolean) to authenticated;
grant execute on function public.department_nearby_groups(integer)                                    to authenticated;
grant execute on function public.department_performance(uuid)                                         to authenticated;
grant execute on function public.public_department_scores(), public.public_stats()                    to anon, authenticated;

-- The server (service role) may do everything.
grant all on all tables    in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- ---------- Realtime: live updates for statuses, notes and notifications ----------
-- Realtime respects the security rules above, so people only receive rows they are allowed to read.
do $$
declare t text;
begin
  foreach t in array array['complaints', 'complaint_updates', 'complaint_status_history', 'notifications', 'fake_reports'] loop
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ---------- Storage: a PRIVATE bucket for photos ----------
-- Only the server uploads files (it checks type and size first) and hands out short-lived signed links.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('complaint-photos', 'complaint-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
-- No storage policies are created on purpose: without a policy, browsers cannot read or write photos directly.