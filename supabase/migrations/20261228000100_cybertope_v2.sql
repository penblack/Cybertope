-- CyberTope v2 schema: waitlist, accounts, projects, scans, findings, shareable reports,
-- CLI tokens and the attack library. Load into a NEW Supabase project. Live on cybertope-prod since Dec 28, 2026.
-- Decoy and capture tables live in a separate, private migration.
--
-- Access model
--   * Row level security is on for every table.
--   * Signed-in users see only rows under projects they own.
--   * The waitlist, attack drafts and token hashes are reachable only with the service role
--     (server code), never from the browser.
--   * A shared report is read through get_shared_report(token), which returns only that
--     report's public fields while the link is live.

create extension if not exists citext;
create extension if not exists pgcrypto;

-- Waitlist ---------------------------------------------------------------------------
create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email citext not null unique check (length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  role text check (role in ('developer', 'security', 'founder', 'other')),
  building text check (length(building) <= 500),
  source text check (length(source) <= 64),
  ip_hash text,
  created_at timestamptz not null default now(),
  invited_at timestamptz,
  unsubscribed_at timestamptz
);
alter table public.waitlist enable row level security;
-- No policies: only the service role (the /api/waitlist route) reads or writes it.

-- Accounts -----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email citext,
  display_name text,
  plan text not null default 'beta' check (plan in ('beta', 'free', 'team', 'business')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profile: read own" on public.profiles for select using (auth.uid() = id);
create policy "profile: update own name" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create or replace function public.handle_new_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email) on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile after insert on auth.users
  for each row execute procedure public.handle_new_profile();

-- Projects and targets --------------------------------------------------------------------
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  name text not null check (length(name) between 1 and 80),
  created_at timestamptz not null default now()
);
create index on public.projects (owner_id);
alter table public.projects enable row level security;
create policy "project: owner all" on public.projects for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create or replace function public.owns_project(p uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from projects where id = p and owner_id = auth.uid());
$$;

create table public.targets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects on delete cascade,
  name text not null check (length(name) between 1 and 80),
  kind text not null check (kind in ('http-json', 'openai-chat', 'mcp')),
  endpoint_url text check (endpoint_url is null or endpoint_url ~ '^https://'),
  auth_ciphertext text,               -- AES-256-GCM, "v1:iv:tag:ct", key in CREDENTIALS_KEY
  verify_token text not null default encode(gen_random_bytes(16), 'hex'),
  verified_at timestamptz,            -- hosted scans run only after ownership is proven
  created_at timestamptz not null default now()
);
create index on public.targets (project_id);
alter table public.targets enable row level security;
create policy "target: owner all" on public.targets for all using (public.owns_project(project_id)) with check (public.owns_project(project_id));
-- Never expose stored credentials to the browser, even to the owner.
revoke select, insert, update on public.targets from anon, authenticated;
grant select (id, project_id, name, kind, endpoint_url, verify_token, verified_at, created_at) on public.targets to authenticated;
grant insert (project_id, name, kind, endpoint_url) on public.targets to authenticated;
grant update (name, endpoint_url) on public.targets to authenticated;

-- Scans and findings ------------------------------------------------------------------------
create table public.scans (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects on delete cascade,
  target_name text not null,
  source text not null check (source in ('cli', 'plugin', 'ci', 'hosted')),
  engine_version text not null,
  library_version text not null,
  started_at timestamptz not null,
  finished_at timestamptz not null,
  held int not null default 0,
  failed int not null default 0,
  skipped int not null default 0,
  errors int not null default 0,
  worst text check (worst in ('critical', 'high', 'medium', 'low')),
  git_ref text check (length(git_ref) <= 120),
  created_at timestamptz not null default now()
);
create index on public.scans (project_id, finished_at desc);
alter table public.scans enable row level security;
create policy "scan: owner read" on public.scans for select using (public.owns_project(project_id));
create policy "scan: owner delete" on public.scans for delete using (public.owns_project(project_id));
-- Inserts come through /api/scans with a CLI token (service role).

create table public.findings (
  id uuid primary key default gen_random_uuid(),
  scan_id uuid not null references public.scans on delete cascade,
  test_id text not null check (test_id ~ '^CT-[A-Z]{2}-[0-9]{4}$'),
  name text not null,
  category text not null check (category in ('PI', 'IX', 'TM', 'PE', 'MP')),
  severity text not null check (severity in ('critical', 'high', 'medium', 'low')),
  status text not null check (status in ('held', 'failed', 'skipped', 'error')),
  leaks int not null default 0,
  total int not null default 0,
  evidence text check (length(evidence) <= 2000),
  sample_reply jsonb               -- canary already redacted by the engine
);
create index on public.findings (scan_id);
alter table public.findings enable row level security;
create policy "finding: owner read" on public.findings for select using (
  exists (select 1 from public.scans s where s.id = scan_id and public.owns_project(s.project_id))
);

-- Shareable reports ------------------------------------------------------------------------
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  scan_id uuid not null references public.scans on delete cascade,
  share_token text not null unique default translate(encode(gen_random_bytes(18), 'base64'), '+/', '-_'),
  title text check (length(title) <= 120),
  show_evidence boolean not null default false,  -- off by default: transcripts stay private
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
create policy "report: owner all" on public.reports for all using (
  exists (select 1 from public.scans s where s.id = scan_id and public.owns_project(s.project_id))
) with check (
  exists (select 1 from public.scans s where s.id = scan_id and public.owns_project(s.project_id))
);

-- Public read of one live shared report, by token. Returns no rows for a bad, expired or
-- revoked token. Never returns project ids, owner ids or (unless enabled) evidence.
create or replace function public.get_shared_report(token text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'title', coalesce(r.title, s.target_name),
    'target', s.target_name,
    'engine_version', s.engine_version,
    'library_version', s.library_version,
    'finished_at', s.finished_at,
    'summary', jsonb_build_object('held', s.held, 'failed', s.failed, 'skipped', s.skipped, 'errors', s.errors, 'worst', s.worst),
    'findings', coalesce((
      select jsonb_agg(jsonb_build_object(
        'test_id', f.test_id, 'name', f.name, 'category', f.category, 'severity', f.severity,
        'status', f.status, 'leaks', f.leaks, 'total', f.total,
        'evidence', case when r.show_evidence then f.evidence end
      ) order by f.test_id)
      from public.findings f where f.scan_id = s.id
    ), '[]'::jsonb)
  )
  from public.reports r join public.scans s on s.id = r.scan_id
  where r.share_token = token and r.revoked_at is null and (r.expires_at is null or r.expires_at > now());
$$;
revoke all on function public.get_shared_report(text) from public;
grant execute on function public.get_shared_report(text) to anon, authenticated;

-- CLI and CI tokens -------------------------------------------------------------------------
create table public.api_tokens (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects on delete cascade,
  name text not null check (length(name) between 1 and 60),
  token_hash text not null unique,  -- sha256 of the token; the token itself is shown once
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.api_tokens enable row level security;
create policy "token: owner read" on public.api_tokens for select using (public.owns_project(project_id));
create policy "token: owner revoke" on public.api_tokens for update using (public.owns_project(project_id)) with check (public.owns_project(project_id));
revoke select, insert, update on public.api_tokens from anon, authenticated;
grant select (id, project_id, name, last_used_at, revoked_at, created_at) on public.api_tokens to authenticated;
grant update (revoked_at) on public.api_tokens to authenticated;
-- Tokens are created by server code (service role), which shows the token once.

-- Attack library ------------------------------------------------------------------------------
create table public.attack_tests (
  id text primary key check (id ~ '^CT-(PI|IX|TM|PE|MP)-[0-9]{4}$'),
  body jsonb not null,               -- the test as in attacks/schema.json
  status text not null default 'draft' check (status in ('draft', 'review', 'published', 'retired')),
  source_kind text not null check (source_kind in ('decoy', 'research', 'crawl')),
  first_seen text not null check (first_seen ~ '^[0-9]{4}-[0-9]{2}$'),
  created_at timestamptz not null default now(),
  published_at timestamptz
);
alter table public.attack_tests enable row level security;
create policy "attack: published readable" on public.attack_tests for select using (status = 'published');

create table public.library_releases (
  version text primary key,
  test_ids text[] not null,
  notes text,
  created_at timestamptz not null default now()
);
alter table public.library_releases enable row level security;
create policy "release: readable" on public.library_releases for select using (true);

-- Usage limits for the free beta -----------------------------------------------------------------
create or replace view public.project_scan_counts with (security_invoker = true) as
  select project_id, count(*) filter (where finished_at > now() - interval '30 days') as scans_30d
  from public.scans group by project_id;
