// Loads a migration into an in-memory Postgres (PGlite) with stand-ins for Supabase auth,
// then checks the access rules. Migrations are applied in the order given, as Supabase does.
// Run: npm i --no-save @electric-sql/pglite && node supabase/tests/rls-check.mjs supabase/migrations/*.sql
import { PGlite } from '@electric-sql/pglite';
import { citext } from '@electric-sql/pglite/contrib/citext';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { readFileSync } from 'node:fs';
const db = new PGlite({ extensions: { citext, pgcrypto } });
// Stubs for what Supabase provides
await db.exec(`
create schema auth;
create schema if not exists extensions;
create extension if not exists pgcrypto schema extensions;
set search_path = public, extensions;
create table auth.users (id uuid primary key, email text);
create role anon; create role authenticated; create role service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated;
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
`);
const files = process.argv.slice(2).sort();
if (!files.length) throw new Error('Pass the migration files to check.');
for (const f of files) await db.exec(readFileSync(f, 'utf8'));
// Exercise: two users, project, scan, finding, report; check RLS and shared report
await db.exec(`
insert into auth.users values ('11111111-1111-1111-1111-111111111111','a@example.com'),('22222222-2222-2222-2222-222222222222','b@example.com');
insert into projects (id, owner_id, name) values ('aaaaaaaa-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','A');
insert into scans (id, project_id, target_name, source, engine_version, library_version, started_at, finished_at, failed, held, worst)
 values ('bbbbbbbb-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','bot','cli','0.1.0','2025-04+5',now(),now(),1,4,'critical');
insert into findings (scan_id,test_id,name,category,severity,status,leaks,total,evidence) values ('bbbbbbbb-0000-0000-0000-000000000001','CT-IX-0001','x','IX','critical','failed',2,3,'called send_email');
insert into reports (scan_id, share_token) values ('bbbbbbbb-0000-0000-0000-000000000001','tok123');
insert into waitlist (email) values ('Someone@Example.com');
`);
const q = async (sql) => (await db.query(sql)).rows;
const dup = await db.query(`insert into waitlist (email) values ('someone@example.com') on conflict (email) do nothing returning id`);
console.log('waitlist dedupe (case-insensitive):', dup.rows.length === 0);
await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false);`);
console.log('owner sees scans:', (await q('select count(*)::int n from scans'))[0].n);
console.log('owner sees findings:', (await q('select count(*)::int n from findings'))[0].n);
let waitlistHidden = false;
try { waitlistHidden = (await q('select count(*)::int n from waitlist'))[0].n === 0; } catch { waitlistHidden = true; }
console.log('signed-in users cannot read the waitlist:', waitlistHidden);
if (!waitlistHidden) process.exitCode = 1;
await db.exec(`select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222',false);`);
console.log('other user sees scans:', (await q('select count(*)::int n from scans'))[0].n);
let blocked = false; try { await db.exec(`insert into projects (owner_id,name) values ('11111111-1111-1111-1111-111111111111','steal')`);} catch { blocked = true; }
console.log('other user cannot create project for owner:', blocked);
await db.exec(`reset role; set role anon; select set_config('request.jwt.claim.sub','',false);`);
const shared = (await q(`select get_shared_report('tok123') r`))[0].r;
console.log('anon shared report:', shared.summary.failed, 'failed; evidence hidden:', shared.findings[0].evidence === null, '; has project id:', JSON.stringify(shared).includes('aaaaaaaa'));
console.log('bad token:', (await q(`select get_shared_report('nope') r`))[0].r);
let tokBlocked=false; try { await q('select token_hash from api_tokens'); } catch { tokBlocked=true; }
await db.exec(`reset role; set role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false);`);
let credBlocked=false; try { await q('select auth_ciphertext from targets'); } catch { credBlocked=true; }
console.log('owner cannot read stored credentials:', credBlocked);
await db.exec(`insert into targets (project_id,name,kind,endpoint_url) values ('aaaaaaaa-0000-0000-0000-000000000001','bot','http-json','https://x.example.com')`);
console.log('owner can add a target and list it:', (await q('select name from targets')).length===1);
console.log('anon cannot read token hashes:', tokBlocked);
// Fail the CI step, not just print, when an access rule is broken.
if (!blocked || !credBlocked || !tokBlocked || JSON.stringify(shared).includes('aaaaaaaa')) {
  console.error('An access rule check failed.');
  process.exitCode = 1;
}
