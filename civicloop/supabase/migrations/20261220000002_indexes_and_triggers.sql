-- =====================================================================
-- CivicLoop database, part 2 of 4: indexes and triggers
-- =====================================================================

-- ---------- Indexes (make searches fast) ----------
create index complaints_location_gix on public.complaints using gist (location);   -- map and distance searches
create index complaints_status_idx        on public.complaints (status);
create index complaints_department_idx    on public.complaints (department_id);
create index complaints_created_at_idx    on public.complaints (created_at desc);
create index complaints_citizen_idx       on public.complaints (citizen_id);
create index complaint_images_complaint_idx   on public.complaint_images (complaint_id);
create index complaint_supports_complaint_idx on public.complaint_supports (complaint_id);
create index complaint_updates_complaint_idx  on public.complaint_updates (complaint_id, created_at);
create index complaint_history_complaint_idx  on public.complaint_status_history (complaint_id, created_at);
create index verifications_complaint_idx      on public.resolution_verifications (complaint_id);
create index notifications_user_idx           on public.notifications (user_id, created_at desc);
create index fake_reports_decision_idx        on public.fake_reports (decision);
create index fake_reports_reporter_idx        on public.fake_reports (reported_by);
create index profiles_department_idx          on public.profiles (department_id);

-- ---------- Keep updated_at fresh ----------
create function public.touch_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger complaints_touch before update on public.complaints for each row execute function public.touch_updated_at();
create trigger profiles_touch   before update on public.profiles   for each row execute function public.touch_updated_at();
create trigger settings_touch   before update on public.settings   for each row execute function public.touch_updated_at();

-- ---------- At most three original photos per complaint ----------
create function public.limit_original_images() returns trigger language plpgsql as $$
begin
  if new.kind = 'original'
     and (select count(*) from public.complaint_images
          where complaint_id = new.complaint_id and kind = 'original') >= 3 then
    raise exception 'A complaint can have at most 3 photos.';
  end if;
  return new;
end $$;
create trigger complaint_images_limit before insert on public.complaint_images
  for each row execute function public.limit_original_images();

-- ---------- A citizen cannot support their own complaint ----------
create function public.prevent_self_support() returns trigger language plpgsql as $$
begin
  if exists (select 1 from public.complaints where id = new.complaint_id and citizen_id = new.user_id) then
    raise exception 'You reported this complaint yourself.';
  end if;
  return new;
end $$;
create trigger complaint_supports_self before insert on public.complaint_supports
  for each row execute function public.prevent_self_support();

-- ---------- Status history can be added to, never edited ----------
create function public.history_is_append_only() returns trigger language plpgsql as $$
begin
  raise exception 'Status history cannot be changed.';
end $$;
create trigger history_no_update before update on public.complaint_status_history
  for each row execute function public.history_is_append_only();

-- ---------- New sign-ups get a CITIZEN profile automatically ----------
-- The role is always "citizen" here, so nobody can make themselves an admin while signing up.
-- Department and admin accounts are created by the server and promoted afterwards.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, role, name, mobile)
  values (
    new.id,
    new.email,
    'citizen',
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1)),
    case when new.raw_user_meta_data ->> 'mobile' ~ '^[0-9]{10}$' then new.raw_user_meta_data ->> 'mobile' end
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();