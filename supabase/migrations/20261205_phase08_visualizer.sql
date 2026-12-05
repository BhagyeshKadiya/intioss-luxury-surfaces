-- INTIOSS AI Visualizer — Phase 08 Private Cloud Schema & Storage Buckets
-- Requires PostgreSQL 15+ (Supabase). All tables enforce Row Level Security (RLS).

create extension if not exists "pgcrypto";

-- 1. Projects (owned by guest_session_id or authenticated user_id)
create table if not exists public.visualizer_projects (
  id text primary key,
  guest_session_id text not null,
  owner_user_id uuid null,
  space_id text null,
  is_custom_upload boolean not null default false,
  application text not null default 'Flooring',
  status text not null default 'created',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_visualizer_projects_session
  on public.visualizer_projects (guest_session_id);

-- 2. Private Assets (original room image, masks)
create table if not exists public.visualizer_assets (
  id uuid primary key default gen_random_uuid(),
  project_id text not null references public.visualizer_projects(id) on delete cascade,
  asset_kind text not null check (asset_kind in ('original_image', 'floor_mask', 'protected_mask')),
  storage_bucket text not null default 'visualizer-private-assets',
  storage_path text not null,
  sha256_hash text not null,
  width integer not null,
  height integer not null,
  mime_type text not null default 'image/png',
  created_at timestamptz not null default now()
);

-- 3. Detected Surfaces
create table if not exists public.visualizer_surfaces (
  id uuid primary key default gen_random_uuid(),
  project_id text not null references public.visualizer_projects(id) on delete cascade,
  surface_type text not null,
  floor_detected boolean not null default false,
  coverage_ratio double precision not null default 0,
  confidence double precision not null default 0,
  mask_asset_id uuid null references public.visualizer_assets(id),
  created_at timestamptz not null default now()
);

-- 4. Perspective Geometry Payloads
create table if not exists public.visualizer_geometry (
  id uuid primary key default gen_random_uuid(),
  project_id text not null references public.visualizer_projects(id) on delete cascade,
  geometry_version text not null,
  geometry_confidence double precision not null default 0,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

-- 5. Async Analysis & Render Jobs
create table if not exists public.visualizer_jobs (
  id text primary key,
  project_id text not null references public.visualizer_projects(id) on delete cascade,
  job_type text not null check (job_type in ('analyze_space', 'render_stone')),
  status text not null check (status in ('queued', 'running', 'completed', 'failed', 'cancelled')),
  stage text not null,
  progress_pct integer not null default 0,
  error_code text null,
  error_message text null,
  duration_ms double precision null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_visualizer_jobs_project
  on public.visualizer_jobs (project_id, created_at desc);

-- 6. Trusted Renderings
create table if not exists public.visualizer_renderings (
  id text primary key,
  project_id text not null references public.visualizer_projects(id) on delete cascade,
  stone_id text not null,
  finish text not null,
  rotation_deg double precision not null default 0,
  scale double precision not null default 1.0,
  storage_bucket text not null default 'visualizer-private-renders',
  storage_path text not null,
  render_report jsonb not null,
  duration_ms double precision null,
  created_at timestamptz not null default now()
);

-- 7. Material Assignments
create table if not exists public.visualizer_material_assignments (
  id uuid primary key default gen_random_uuid(),
  project_id text not null references public.visualizer_projects(id) on delete cascade,
  surface_id uuid null references public.visualizer_surfaces(id) on delete set null,
  stone_id text not null,
  finish text not null default 'polished',
  rotation_deg double precision not null default 0,
  scale double precision not null default 1.0,
  assigned_at timestamptz not null default now()
);

-- 8. Canonical Texture Versions
create table if not exists public.visualizer_texture_versions (
  stone_id text primary key,
  texture_version text not null,
  source_hash text not null,
  prepared_storage_path text not null,
  warnings jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- 9. Usage & Cost Telemetry Events
create table if not exists public.visualizer_usage_events (
  id uuid primary key default gen_random_uuid(),
  project_id text null references public.visualizer_projects(id) on delete set null,
  guest_session_id text null,
  event_type text not null,
  provider text not null default 'python-cv',
  duration_ms double precision null,
  estimated_cost_usd numeric(10, 6) null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security on all tables
alter table public.visualizer_projects enable row level security;
alter table public.visualizer_assets enable row level security;
alter table public.visualizer_surfaces enable row level security;
alter table public.visualizer_geometry enable row level security;
alter table public.visualizer_jobs enable row level security;
alter table public.visualizer_renderings enable row level security;
alter table public.visualizer_material_assignments enable row level security;
alter table public.visualizer_texture_versions enable row level security;
alter table public.visualizer_usage_events enable row level security;

-- Strict deny-all anon/public policies (server-side service_role bypasses RLS safely;
-- authenticated users can only read their own owned projects)
create policy "authenticated_read_own_projects"
  on public.visualizer_projects for select
  to authenticated
  using (owner_user_id = auth.uid());

-- Private Storage Buckets (non-public; signed short-TTL URLs minted server-side only)
insert into storage.buckets (id, name, public)
values
  ('visualizer-private-assets', 'visualizer-private-assets', false),
  ('visualizer-private-renders', 'visualizer-private-renders', false),
  ('visualizer-canonical-textures', 'visualizer-canonical-textures', false)
on conflict (id) do nothing;
