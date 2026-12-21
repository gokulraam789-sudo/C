-- =====================================================================
-- CivicLoop database, part 1 of 4: extension, types and tables
-- =====================================================================

-- PostGIS gives us geography points and distance searches (ST_DWithin).
create extension if not exists postgis with schema extensions;

-- ---------- Types (fixed lists of allowed values) ----------
create type public.user_role as enum ('citizen', 'department', 'admin');
create type public.complaint_status as enum
  ('Submitted', 'Under Review', 'In Progress', 'Resolution Submitted', 'Resolved', 'Reopened');
create type public.image_kind as enum ('original', 'resolution');
create type public.capture_method as enum ('camera', 'gallery');
create type public.verdict as enum ('confirmed', 'rejected');
create type public.fake_decision as enum ('pending', 'confirmed', 'not_fake');

-- ---------- Complaint IDs: CL-YYYY-NNNN ----------
-- A sequence is concurrency-safe: two people can never get the same number.
-- Numbers only go up. Gaps are fine.
create sequence public.complaint_seq start 1;

create function public.generate_complaint_id() returns text
language sql volatile as $$
  select 'CL-' || to_char(now() at time zone 'Asia/Kolkata', 'YYYY') || '-'
         || lpad(nextval('public.complaint_seq')::text, 4, '0')
$$;

-- ---------- departments ----------
create table public.departments (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique check (char_length(btrim(name)) >= 2),
  code        text not null unique check (char_length(btrim(code)) >= 2),
  email       text not null check (email ~ '^\S+@\S+\.\S+$'),
  accept_days smallint not null default 3 check (accept_days in (3, 5, 7)),
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ---------- settings (always exactly one row) ----------
create table public.settings (
  id                 smallint primary key default 1 check (id = 1),
  duplicate_radius_m integer not null default 100 check (duplicate_radius_m between 10 and 1000),
  updated_at         timestamptz not null default now()
);
insert into public.settings (id) values (1);

-- ---------- profiles (one row per login account) ----------
create table public.profiles (
  id                 uuid primary key references auth.users (id) on delete cascade,
  email              text not null unique,
  role               public.user_role not null default 'citizen',
  department_id      uuid references public.departments (id),
  name               text not null check (char_length(btrim(name)) >= 1),
  mobile             text check (mobile is null or mobile ~ '^[0-9]{10}$'),
  active             boolean not null default true,
  removed_for_misuse boolean not null default false,
  removed_reason     text,
  removed_at         timestamptz,
  created_by         uuid references public.profiles (id) on delete set null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  -- only department users belong to a department
  constraint profiles_department_rule check ((role = 'department') = (department_id is not null))
);

-- ---------- complaints ----------
create table public.complaints (
  id                  text primary key default public.generate_complaint_id(),
  title               text not null check (char_length(btrim(title)) between 3 and 150),
  description         text not null check (char_length(btrim(description)) >= 10),
  status              public.complaint_status not null default 'Submitted',
  citizen_id          uuid not null references public.profiles (id),
  department_id       uuid references public.departments (id),
  location            extensions.geography(Point, 4326) not null,
  latitude            double precision generated always as (extensions.st_y(location::extensions.geometry)) stored,
  longitude           double precision generated always as (extensions.st_x(location::extensions.geometry)) stored,
  accuracy_m          real,
  address             text not null default 'Chennai',
  created_at          timestamptz not null default now(),
  assigned_at         timestamptz,
  acceptance_deadline timestamptz,
  accepted_at         timestamptz,
  resolution_days     smallint check (resolution_days between 1 and 15),
  expected_completion timestamptz,
  resolved_at         timestamptz,
  reopen_count        integer not null default 0 check (reopen_count >= 0),
  is_fake             boolean not null default false,
  fake_at             timestamptz,
  updated_at          timestamptz not null default now(),
  -- no department means nothing is assigned yet
  constraint complaints_assignment_rule check
    (department_id is not null or (assigned_at is null and acceptance_deadline is null and accepted_at is null)),
  -- accepting a complaint sets the promised days and date together
  constraint complaints_promise_rule check
    ((accepted_at is null and resolution_days is null and expected_completion is null)
     or (accepted_at is not null and resolution_days is not null and expected_completion is not null)),
  constraint complaints_resolved_rule check ((status = 'Resolved') = (resolved_at is not null)),
  constraint complaints_fake_rule check (is_fake = (fake_at is not null))
);

-- ---------- complaint_images ----------
create table public.complaint_images (
  id             uuid primary key default gen_random_uuid(),
  complaint_id   text not null references public.complaints (id) on delete cascade,
  kind           public.image_kind not null default 'original',
  capture_method public.capture_method not null default 'gallery',
  storage_path   text,               -- path inside the private "complaint-photos" bucket (empty for demo photos)
  caption        text,
  gps_accuracy_m real,
  captured_at    timestamptz not null default now(),
  created_at     timestamptz not null default now()
);

-- ---------- complaint_supports ("I am affected too") ----------
create table public.complaint_supports (
  user_id      uuid not null references public.profiles (id) on delete cascade,
  complaint_id text not null references public.complaints (id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (user_id, complaint_id)          -- one support per citizen per complaint
);

-- ---------- complaint_updates (notes and activity) ----------
create table public.complaint_updates (
  id          bigint generated always as identity primary key,
  complaint_id text not null references public.complaints (id) on delete cascade,
  actor_id    uuid references public.profiles (id) on delete set null,
  actor_name  text not null,
  update_type text not null check (update_type in ('assignment', 'acceptance', 'rejection', 'progress', 'resolution')),
  description text not null,
  created_at  timestamptz not null default now()
);

-- ---------- complaint_status_history (never edited) ----------
create table public.complaint_status_history (
  id              bigint generated always as identity primary key,
  complaint_id    text not null references public.complaints (id) on delete cascade,
  previous_status public.complaint_status,
  new_status      public.complaint_status not null,
  actor_id        uuid references public.profiles (id) on delete set null,
  actor_name      text not null,
  note            text not null default '',
  created_at      timestamptz not null default now()
);

-- ---------- resolution_verifications (the citizen's decisions) ----------
create table public.resolution_verifications (
  id           bigint generated always as identity primary key,
  complaint_id text not null references public.complaints (id) on delete cascade,
  attempt      integer not null check (attempt >= 1),
  verdict      public.verdict not null,
  reason       text,
  citizen_id   uuid not null references public.profiles (id),
  created_at   timestamptz not null default now(),
  unique (complaint_id, attempt),
  constraint verification_reason_rule check (verdict = 'confirmed' or char_length(btrim(coalesce(reason, ''))) >= 10)
);

-- ---------- notifications ----------
create table public.notifications (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  type         text not null default 'general'
               check (type in ('assignment', 'rejection', 'status', 'progress', 'resolution', 'reopened',
                               'support', 'fake_report', 'fake_decision', 'account', 'general')),
  title        text not null,
  body         text not null default '',
  complaint_id text references public.complaints (id) on delete set null,
  link         text,
  read         boolean not null default false,
  created_at   timestamptz not null default now()
);

-- ---------- fake_reports (department reports, admin decides) ----------
create table public.fake_reports (
  id              uuid primary key default gen_random_uuid(),
  complaint_id    text not null references public.complaints (id) on delete cascade,
  department_id   uuid not null references public.departments (id),
  reported_by     uuid not null references public.profiles (id),
  reason          text not null check (char_length(btrim(reason)) >= 10),
  decision        public.fake_decision not null default 'pending',
  reviewed_by     uuid references public.profiles (id),
  reviewed_at     timestamptz,
  admin_note      text not null default '',
  account_removed text check (account_removed in ('citizen', 'department')),
  created_at      timestamptz not null default now(),
  unique (complaint_id, department_id),       -- a department can report a complaint once
  constraint fake_review_rule check ((decision = 'pending') = (reviewed_at is null))
);

-- ---------- account_creation_log (who created which account) ----------
create table public.account_creation_log (
  id               uuid primary key default gen_random_uuid(),
  kind             text not null check (kind in ('department', 'department_account', 'admin_account')),
  target_id        uuid not null,
  target_name      text not null,
  target_email     text not null default '',
  detail           text not null default '',
  created_by       uuid references public.profiles (id) on delete set null,
  created_by_name  text not null,
  created_by_email text not null default '',
  created_at       timestamptz not null default now()
);