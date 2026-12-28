import { createServerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';

export async function POST(req: NextRequest) {
  const cookieStore = cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get: (name: string) => cookieStore.get(name)?.value,
        set: (name: string, value: string, options: Record<string, unknown>) => {
          cookieStore.set({ name, value, ...options });
        },
        remove: (name: string, options: Record<string, unknown>) => {
          cookieStore.set({ name, value: '', ...options });
        },
      },
    }
  );
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL('/', req.nextUrl.origin), { status: 303 });
}
