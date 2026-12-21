-- =====================================================================
-- CivicLoop database, part 3 of 4: helper functions, search functions, public views
-- =====================================================================

-- ---------- Who is the logged-in user? (used by the security rules) ----------
-- Deactivated accounts return nothing, so they lose all access.
create function public.current_user_role() returns public.user_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and active
$$;

create function public.current_department_id() returns uuid
language sql stable security definer set search_path = public as $$
  select department_id from public.profiles where id = auth.uid() and active and role = 'department'
$$;

-- ---------- Public-safe views (no names, no phone numbers, no photos) ----------
-- A view runs with its owner's rights, so anonymous visitors can read these two views
-- even though they cannot read the real tables.
create view public.public_departments as
  select id, name, code from public.departments where active;

create view public.public_complaints as
  select c.id, c.title, c.department_id, d.name as department_name, c.status,
         c.latitude, c.longitude, c.address, c.created_at,
         (select count(*)::int from public.complaint_supports s where s.complaint_id = c.id) as support_count
  from public.complaints c
  left join public.departments d on d.id = c.department_id
  where not c.is_fake;

-- ---------- nearby_complaints: complaints near a point ----------
-- Uses PostGIS ST_DWithin on a geography column. Used by the "affected too" suggestions
-- on the Report an Issue page and by the Nearby Issues map.
create function public.nearby_complaints(
  p_lat double precision,
  p_lng double precision,
  p_department uuid default null,
  p_radius integer default null,
  p_open_only boolean default true
) returns table (
  id text, title text, department_id uuid, department_name text, status public.complaint_status,
  latitude double precision, longitude double precision, address text, created_at timestamptz,
  support_count integer, distance_m double precision, is_mine boolean, supported_by_me boolean
)
language sql stable security definer set search_path = public, extensions as $$
  with p as (
    select least(greatest(coalesce(p_radius, (select duplicate_radius_m from public.settings where id = 1), 100), 10), 1000) as r,
           st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography as pt
  )
  select c.id, c.title, c.department_id, d.name, c.status, c.latitude, c.longitude, c.address, c.created_at,
         (select count(*)::int from public.complaint_supports s where s.complaint_id = c.id),
         st_distance(c.location, p.pt),
         c.citizen_id = auth.uid(),
         exists (select 1 from public.complaint_supports s where s.complaint_id = c.id and s.user_id = auth.uid())
  from public.complaints c
  cross join p
  left join public.departments d on d.id = c.department_id
  where not c.is_fake
    and st_dwithin(c.location, p.pt, p.r)
    and (p_department is null or c.department_id = p_department)
    and (not p_open_only or c.status <> 'Resolved')
  order by st_distance(c.location, p.pt)
$$;

-- ---------- department_nearby_groups: the department's "Nearby Complaints" page ----------
-- Open complaints of the caller's own department that are within p_radius metres of each other
-- (directly or through other complaints) are returned as one group. This is "chained" grouping.
-- Coordinates are converted to UTM zone 44N (EPSG:32644), which covers Chennai, so the radius is in metres.
create function public.department_nearby_groups(p_radius integer default 100)
returns table (
  group_key text, group_size integer, spread_m double precision,
  id text, title text, status public.complaint_status, address text,
  accepted_at timestamptz, acceptance_deadline timestamptz, expected_completion timestamptz,
  distance_from_center_m double precision
)
language sql stable security invoker set search_path = public, extensions as $$
  with mine as (
    select c.id, c.title, c.status, c.address, c.accepted_at, c.acceptance_deadline, c.expected_completion,
           st_transform(c.location::geometry, 32644) as g
    from public.complaints c
    where c.department_id = public.current_department_id() and not c.is_fake and c.status <> 'Resolved'
  ),
  clustered as (
    select m.*, st_clusterdbscan(m.g, eps := least(greatest(p_radius, 10), 1000), minpoints := 2) over () as cid
    from mine m
  ),
  grouped as (
    select cl.*,
           count(*)  over (partition by cl.cid) as n,
           min(cl.id) over (partition by cl.cid) as gkey,
           st_centroid(st_collect(cl.g) over (partition by cl.cid)) as centre,
           (select coalesce(max(st_distance(cl.g, o.g)), 0) from clustered o where o.cid = cl.cid) as row_spread
    from clustered cl
    where cl.cid is not null
  )
  select gr.gkey, gr.n::int, max(gr.row_spread) over (partition by gr.cid),
         gr.id, gr.title, gr.status, gr.address, gr.accepted_at, gr.acceptance_deadline, gr.expected_completion,
         st_distance(gr.g, gr.centre)
  from grouped gr
  order by gr.n desc, gr.gkey, st_distance(gr.g, gr.centre)
$$;

-- ---------- Department performance score (out of 100) ----------
-- On-time 35% | Resolution rate 25% | Low reopen rate 20% | Citizen satisfaction 20%.
-- Every figure is worked out from real records. A metric with no data scores 75.
--  on-time   = evidence submissions made on or before the promised date / all evidence submissions
--  rate      = resolved complaints / all complaints assigned to the department
--  low reopen= 100 - (citizen rejections / evidence submissions)
--  satisfaction = confirmed verifications / all verifications
create function public.department_performance(p_department uuid)
returns table (
  department_id uuid, assigned_count integer, resolved_count integer,
  evidence_submissions integer, on_time_submissions integer,
  rejected_verifications integer, total_verifications integer, confirmed_verifications integer,
  on_time_score numeric, resolution_rate_score numeric, low_reopen_score numeric, satisfaction_score numeric,
  score numeric
)
language sql stable security definer set search_path = public as $$
  with c as (select * from public.complaints where department_id = p_department and not is_fake),
  sub as (
    select h.created_at, c.expected_completion
    from public.complaint_status_history h join c on c.id = h.complaint_id
    where h.new_status = 'Resolution Submitted'
  ),
  ver as (select v.verdict from public.resolution_verifications v join c on c.id = v.complaint_id),
  agg as (
    select (select count(*) from c)::int                                        as assigned,
           (select count(*) from c where status = 'Resolved')::int              as resolved,
           (select count(*) from sub)::int                                      as submissions,
           (select count(*) from sub where expected_completion is not null and created_at <= expected_completion)::int as on_time,
           (select count(*) from ver where verdict = 'rejected')::int           as rejected,
           (select count(*) from ver)::int                                      as verifications,
           (select count(*) from ver where verdict = 'confirmed')::int          as confirmed
  ),
  m as (
    select a.*,
      case when submissions > 0    then 100.0 * on_time / submissions        else 75 end as s_on_time,
      case when assigned > 0       then 100.0 * resolved / assigned          else 75 end as s_rate,
      case when submissions > 0    then 100.0 - 100.0 * rejected / submissions else 75 end as s_reopen,
      case when verifications > 0  then 100.0 * confirmed / verifications    else 75 end as s_sat
    from agg a
  )
  select p_department, assigned, resolved, submissions, on_time, rejected, verifications, confirmed,
         round(s_on_time::numeric, 1), round(s_rate::numeric, 1), round(s_reopen::numeric, 1), round(s_sat::numeric, 1),
         round((s_on_time * 0.35 + s_rate * 0.25 + s_reopen * 0.20 + s_sat * 0.20)::numeric, 1)
  from m
$$;

-- Scores of all active departments (shown on the public dashboard).
create function public.public_department_scores()
returns table (department_id uuid, name text, assigned_count integer, resolved_count integer, score numeric)
language sql stable security definer set search_path = public as $$
  select d.id, d.name, p.assigned_count, p.resolved_count, p.score
  from public.departments d
  cross join lateral public.department_performance(d.id) p
  where d.active
  order by p.score desc, d.name
$$;

-- ---------- Public dashboard numbers (totals only, nothing private) ----------
create function public.public_stats() returns jsonb
language sql stable security definer set search_path = public as $$
  with live as (select * from public.complaints where not is_fake),
  this_month as (select date_trunc('month', now() at time zone 'Asia/Kolkata') as m)
  select jsonb_build_object(
    'total',    (select count(*) from live),
    'resolved', (select count(*) from live where status = 'Resolved'),
    'open',     (select count(*) from live where status <> 'Resolved'),
    'avg_resolution_days',
        (select round(avg(extract(epoch from (resolved_at - created_at)) / 86400)::numeric, 1) from live where status = 'Resolved'),
    'by_status',
        (select coalesce(jsonb_agg(jsonb_build_object('name', status, 'value', n) order by status), '[]'::jsonb)
         from (select status::text as status, count(*) as n from live group by status) s),
    'by_department',
        (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'value', n) order by name), '[]'::jsonb)
         from (select coalesce(d.name, 'Not assigned') as name, count(*) as n
               from live l left join public.departments d on d.id = l.department_id group by 1) s),
    'monthly',
        (select jsonb_agg(jsonb_build_object(
                  'month', to_char(g, 'Mon'),
                  'reported', (select count(*) from live where date_trunc('month', created_at at time zone 'Asia/Kolkata') = g),
                  'resolved', (select count(*) from live where status = 'Resolved'
                                 and date_trunc('month', resolved_at at time zone 'Asia/Kolkata') = g)) order by g)
         from this_month, generate_series(this_month.m - interval '5 months', this_month.m, interval '1 month') g)
  )
$$;

-- ---------- Monthly misuse counts (used only by the server) ----------
-- The count resets by itself every calendar month (India time) because it only looks at this month.
create function public.citizen_fake_count(p_user uuid) returns integer
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.complaints
  where citizen_id = p_user and is_fake
    and date_trunc('month', fake_at at time zone 'Asia/Kolkata') = date_trunc('month', now() at time zone 'Asia/Kolkata')
$$;

create function public.department_misuse_count(p_user uuid) returns integer
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.fake_reports
  where reported_by = p_user and decision = 'not_fake'
    and date_trunc('month', reviewed_at at time zone 'Asia/Kolkata') = date_trunc('month', now() at time zone 'Asia/Kolkata')
$$;

-- ---------- Used by the demo seed script so new complaint numbers continue after the demo ones ----------
create function public.admin_set_complaint_seq(p_value bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform setval('public.complaint_seq', greatest(p_value, (select last_value from public.complaint_seq)), true);
end $$;