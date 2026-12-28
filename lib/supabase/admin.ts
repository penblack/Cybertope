import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Server-only Supabase client with the service role. Returns null when the new
// project's keys are not configured yet, so routes can answer "not open yet".
let cached: SupabaseClient | null | undefined;

export function getAdmin(): SupabaseClient | null {
  if (cached !== undefined) return cached;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  cached = url && key && !url.includes('example.supabase.co') ? createClient(url, key, { auth: { persistSession: false } }) : null;
  return cached;
}

export function getAnon(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key && !url.includes('example.supabase.co') ? createClient(url, key, { auth: { persistSession: false } }) : null;
}
