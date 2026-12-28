# Database

`schema.sql` is the v1 schema for the old, frozen project. Don't load it into the new one.

The new project is `cybertope-prod` (us-east-1, free plan), created Dec 28, 2026, with every file in
`migrations/` applied and the access rules checked as each role. For any other project, run them in order, either with the
Supabase connector, `supabase db push`, or by pasting each file into the SQL editor.

Then add these to Vercel (Production and Preview):

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `CREDENTIALS_KEY` (32 random bytes, base64) for stored target credentials
- `WAITLIST_SALT` (any long random string) so IP addresses are stored only as salted hashes

The decoy and capture tables are in a private migration kept outside this public repo.
