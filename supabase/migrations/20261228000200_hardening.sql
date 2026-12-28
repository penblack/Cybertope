-- Applied to cybertope-prod on Dec 28, 2026, right after the v2 schema.
-- Tightens what the browser roles can touch. Row level security already blocks these rows;
-- this removes the grants too, so a policy mistake later can't expose them.
revoke all on public.waitlist from anon, authenticated;
revoke all on public.profiles, public.projects, public.scans, public.findings, public.reports from anon;
revoke insert, update, delete, truncate, references, trigger on public.attack_tests, public.library_releases from anon, authenticated;
revoke insert, update, delete, truncate, references, trigger on public.project_scan_counts from anon, authenticated;
revoke all on public.project_scan_counts from anon;
revoke insert, delete, truncate, references, trigger on public.scans, public.findings from authenticated;
revoke truncate, references, trigger on public.profiles, public.projects, public.reports from authenticated;
revoke insert, delete on public.profiles from authenticated;

-- The trigger function is never called directly.
revoke execute on function public.handle_new_profile() from public, anon, authenticated;
-- Ownership check is for signed-in users' policies only.
revoke execute on function public.owns_project(uuid) from public, anon;
grant execute on function public.owns_project(uuid) to authenticated;

-- Keep extensions out of the exposed schema.
alter extension citext set schema extensions;

-- Postgres 17 has no base64url encoding; build the URL-safe token by hand (24 chars).
alter table public.reports alter column share_token
  set default translate(encode(extensions.gen_random_bytes(18), 'base64'), '+/', '-_');
