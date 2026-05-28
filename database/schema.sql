-- ============================================================================
-- RDA Realty Dashboard — Supabase Schema
-- Version: 1.0
-- Date: 2026-05-28
-- ============================================================================
-- Run this in Supabase SQL Editor after creating a new project.
-- It enables required extensions, creates all tables, indexes, enums, RLS
-- policies, and helper functions.
-- ============================================================================

-- ---------- Extensions ----------
create extension if not exists "uuid-ossp";
create extension if not exists "pg_trgm";       -- fuzzy search on locality / project name
create extension if not exists "postgis";       -- optional: geo queries by pin code radius

-- ============================================================================
-- ENUMS
-- ============================================================================
create type user_role        as enum ('admin', 'employee');
create type project_source   as enum ('maharera_auto', 'manual_prelaunch', 'manual_other');
create type project_status   as enum ('pre_launch', 'under_construction', 'rtm', 'oc_received');
create type doc_type         as enum ('registration_cert', 'sanctioned_plan', 'completion_cert',
                                      'sale_agreement', 'approval', 'other');
create type lead_source      as enum ('meta_ads', 'whatsapp_group', 'website',
                                      'google_ads', 'phone', 'manual', 'backlog_import');
create type lead_quality     as enum ('unverified', 'good', 'bad');
create type call_status      as enum ('not_called', 'call_done', 'call_not_received',
                                      'callback_scheduled', 'visit_booked',
                                      'closed_won', 'closed_lost');
create type sub_status       as enum ('hot', 'warm', 'cold', 'fake');
create type resource_type    as enum ('brochure', 'video', 'floor_plan', 'price_sheet',
                                      'virtual_tour', 'image', 'other');

-- ============================================================================
-- PROFILES  (mirrors auth.users with our app-specific fields)
-- ============================================================================
create table profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  email           text unique not null,
  full_name       text,
  phone           text,
  role            user_role not null default 'employee',
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- Seed the three admins once auth.users exists for them
-- (do this manually via Supabase auth UI, then UPDATE role='admin')

-- ============================================================================
-- PROJECTS  (MahaRERA + pre-launch manual entries)
-- ============================================================================
create table projects (
  id                  uuid primary key default uuid_generate_v4(),
  source              project_source not null,
  maharera_id         text unique,                       -- nullable for pre-launch
  name                text not null,
  builder_name        text not null,
  locality            text,
  city                text,
  pin_code            text,
  state               text default 'Maharashtra',
  address             text,
  lat                 numeric(9,6),
  lng                 numeric(9,6),
  project_type        text,                              -- residential / commercial / mixed
  status              project_status not null default 'under_construction',
  registration_status text,
  registration_date   date,
  possession_date     date,
  completion_date     date,
  total_units         int,
  total_buildings     int,
  bhk_config          jsonb,                             -- {"2BHK": {area:[600,800], price:[5e6,7e6]}}
  price_min           numeric(14,2),
  price_max           numeric(14,2),
  carpet_area_min     numeric(8,2),
  carpet_area_max     numeric(8,2),
  amenities           text[],
  description         text,
  cover_image_url     text,
  raw_payload         jsonb,                             -- full scraped blob for reference
  last_scraped_at     timestamptz,
  created_by          uuid references profiles(id),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index projects_pin_code_idx       on projects(pin_code);
create index projects_locality_trgm_idx  on projects using gin (locality gin_trgm_ops);
create index projects_name_trgm_idx      on projects using gin (name gin_trgm_ops);
create index projects_builder_trgm_idx   on projects using gin (builder_name gin_trgm_ops);
create index projects_status_idx         on projects(status);
create index projects_source_idx         on projects(source);
create index projects_price_idx          on projects(price_min, price_max);

-- ============================================================================
-- PROJECT DOCUMENTS  (PDFs in Drive)
-- ============================================================================
create table project_documents (
  id              uuid primary key default uuid_generate_v4(),
  project_id      uuid not null references projects(id) on delete cascade,
  doc_type        doc_type not null default 'other',
  file_name       text not null,
  drive_file_id   text not null,
  drive_url       text not null,
  file_size_kb    int,
  mime_type       text,
  uploaded_by     uuid references profiles(id),         -- null = auto-scraped
  uploaded_at     timestamptz not null default now()
);
create index pdoc_project_idx on project_documents(project_id);

-- ============================================================================
-- LEADS
-- ============================================================================
create table leads (
  id                  uuid primary key default uuid_generate_v4(),
  source              lead_source not null,
  source_detail       text,
  name                text,
  phone               text,
  email               text,
  whatsapp_number     text,
  location_interest   text,
  pin_code_interest   text,
  budget_min          numeric(14,2),
  budget_max          numeric(14,2),
  bhk_interest        text,                              -- e.g. "2BHK,3BHK"
  project_interest_id uuid references projects(id),     -- nullable
  assigned_to         uuid references profiles(id),
  assigned_by         uuid references profiles(id),
  assigned_at         timestamptz,
  lead_quality        lead_quality not null default 'unverified',
  call_status         call_status not null default 'not_called',
  sub_status          sub_status,
  remarks             text,
  next_action_date    date,
  raw_payload         jsonb,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index leads_assigned_idx     on leads(assigned_to);
create index leads_status_idx       on leads(call_status);
create index leads_quality_idx      on leads(lead_quality);
create index leads_source_idx       on leads(source);
create index leads_pin_idx          on leads(pin_code_interest);
create index leads_phone_idx        on leads(phone);
create index leads_created_idx      on leads(created_at desc);

-- ============================================================================
-- LEAD STATUS HISTORY  (audit trail every status change)
-- ============================================================================
create table lead_status_history (
  id              uuid primary key default uuid_generate_v4(),
  lead_id         uuid not null references leads(id) on delete cascade,
  changed_by      uuid references profiles(id),
  field_changed   text not null,
  old_value       text,
  new_value       text,
  remarks         text,
  created_at      timestamptz not null default now()
);
create index lsh_lead_idx on lead_status_history(lead_id);

-- ============================================================================
-- RESOURCES  (brochures, videos, floor plans — shareable on call)
-- ============================================================================
create table resources (
  id              uuid primary key default uuid_generate_v4(),
  project_id      uuid references projects(id) on delete set null,
  builder_name    text,                                  -- builder-level fallback
  resource_type   resource_type not null,
  title           text not null,
  description     text,
  drive_file_id   text not null,
  drive_url       text not null,
  thumbnail_url   text,
  file_size_kb    int,
  view_count      int not null default 0,
  uploaded_by     uuid references profiles(id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index resources_project_idx  on resources(project_id);
create index resources_builder_idx  on resources(builder_name);
create index resources_type_idx     on resources(resource_type);

-- ============================================================================
-- CALL LOGS  (optional but useful — every employee call)
-- ============================================================================
create table call_logs (
  id              uuid primary key default uuid_generate_v4(),
  lead_id         uuid not null references leads(id) on delete cascade,
  employee_id     uuid not null references profiles(id),
  outcome         call_status,
  duration_seconds int,
  notes           text,
  called_at       timestamptz not null default now()
);
create index calllog_lead_idx     on call_logs(lead_id);
create index calllog_employee_idx on call_logs(employee_id);

-- ============================================================================
-- ADMIN AUDIT LOG  (track admin actions)
-- ============================================================================
create table admin_audit_log (
  id              uuid primary key default uuid_generate_v4(),
  action          text not null,
  entity_type     text,
  entity_id       uuid,
  performed_by    uuid references profiles(id),
  details         jsonb,
  created_at      timestamptz not null default now()
);

-- ============================================================================
-- UPDATED_AT TRIGGER
-- ============================================================================
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger profiles_updated_at  before update on profiles
  for each row execute function set_updated_at();
create trigger projects_updated_at  before update on projects
  for each row execute function set_updated_at();
create trigger leads_updated_at     before update on leads
  for each row execute function set_updated_at();
create trigger resources_updated_at before update on resources
  for each row execute function set_updated_at();

-- ============================================================================
-- HELPER: is_admin(uid)
-- ============================================================================
create or replace function is_admin(uid uuid)
returns boolean as $$
  select exists (select 1 from profiles where id = uid and role = 'admin' and is_active);
$$ language sql stable;

-- ============================================================================
-- AUTO-PROFILE on signup  (when an admin creates a user via Supabase auth)
-- ============================================================================
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', new.email));
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================
alter table profiles            enable row level security;
alter table projects            enable row level security;
alter table project_documents   enable row level security;
alter table leads               enable row level security;
alter table lead_status_history enable row level security;
alter table resources           enable row level security;
alter table call_logs           enable row level security;
alter table admin_audit_log     enable row level security;

-- ---------- PROFILES ----------
create policy "profiles read own or admin reads all" on profiles
  for select using (id = auth.uid() or is_admin(auth.uid()));
create policy "profiles admin writes" on profiles
  for all using (is_admin(auth.uid())) with check (is_admin(auth.uid()));
create policy "profiles update own basic" on profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- ---------- PROJECTS (any authenticated user reads; admins write; employees create manual) ----------
create policy "projects read all authenticated" on projects
  for select using (auth.uid() is not null);
create policy "projects insert admin or employee manual" on projects
  for insert with check (auth.uid() is not null);
create policy "projects update admin only" on projects
  for update using (is_admin(auth.uid())) with check (is_admin(auth.uid()));
create policy "projects delete admin only" on projects
  for delete using (is_admin(auth.uid()));

-- ---------- PROJECT DOCUMENTS ----------
create policy "pdoc read all authenticated" on project_documents
  for select using (auth.uid() is not null);
create policy "pdoc write authenticated" on project_documents
  for insert with check (auth.uid() is not null);
create policy "pdoc admin update/delete" on project_documents
  for update using (is_admin(auth.uid()));
create policy "pdoc admin delete" on project_documents
  for delete using (is_admin(auth.uid()));

-- ---------- LEADS  (employee sees ONLY their own; admin sees all) ----------
create policy "leads read own or admin" on leads
  for select using (assigned_to = auth.uid() or is_admin(auth.uid()));
create policy "leads admin insert" on leads
  for insert with check (is_admin(auth.uid()) or auth.uid() is not null);
create policy "leads update own or admin" on leads
  for update using (assigned_to = auth.uid() or is_admin(auth.uid()))
             with check (assigned_to = auth.uid() or is_admin(auth.uid()));
create policy "leads admin delete" on leads
  for delete using (is_admin(auth.uid()));

-- ---------- LEAD STATUS HISTORY ----------
create policy "lsh read own lead or admin" on lead_status_history
  for select using (
    is_admin(auth.uid()) or
    exists (select 1 from leads l where l.id = lead_id and l.assigned_to = auth.uid())
  );
create policy "lsh insert authenticated" on lead_status_history
  for insert with check (auth.uid() is not null);

-- ---------- RESOURCES ----------
create policy "resources read all authenticated" on resources
  for select using (auth.uid() is not null);
create policy "resources insert authenticated" on resources
  for insert with check (auth.uid() is not null);
create policy "resources update own or admin" on resources
  for update using (uploaded_by = auth.uid() or is_admin(auth.uid()));
create policy "resources admin delete" on resources
  for delete using (is_admin(auth.uid()));

-- ---------- CALL LOGS ----------
create policy "calllog read own or admin" on call_logs
  for select using (employee_id = auth.uid() or is_admin(auth.uid()));
create policy "calllog insert own" on call_logs
  for insert with check (employee_id = auth.uid());

-- ---------- ADMIN AUDIT LOG ----------
create policy "audit read admin" on admin_audit_log
  for select using (is_admin(auth.uid()));
create policy "audit insert authenticated" on admin_audit_log
  for insert with check (auth.uid() is not null);

-- ============================================================================
-- DONE
-- ============================================================================
