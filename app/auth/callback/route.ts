import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/auth-helpers-nextjs';

// Finishes a magic-link sign-in: swaps the one-time code for a session cookie.
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code');
  const fail = NextResponse.redirect(new URL('/login?error=link', req.nextUrl.origin));
  if (!code || process.env.NEXT_PUBLIC_BETA_OPEN !== '1') return fail;
  const store = cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      get: (n: string) => store.get(n)?.value,
      set: (n: string, v: string, o: Record<string, unknown>) => {
        store.set({ name: n, value: v, ...o });
      },
      remove: (n: string, o: Record<string, unknown>) => {
        store.set({ name: n, value: '', ...o });
      },
    },
  });
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return fail;
  return NextResponse.redirect(new URL('/dashboard', req.nextUrl.origin));
}
