import { NextRequest, NextResponse } from 'next/server';

// Stores the owner's dashboard key in a private cookie, then sends them to the dashboard
// without the key in the address bar. The key is checked by the database, not here.

const COOKIE = 'ct_owner';
const KEY = /^[A-Za-z0-9_-]{32,128}$/;

function enter(req: NextRequest, key: string | null) {
  const res = NextResponse.redirect(new URL('/ops/intel', req.url), 303);
  res.headers.set('cache-control', 'no-store');
  res.headers.set('referrer-policy', 'no-referrer');
  if (key && KEY.test(key)) {
    res.cookies.set(COOKIE, key, { httpOnly: true, secure: true, sameSite: 'strict', path: '/ops', maxAge: 60 * 60 * 24 * 30 });
  }
  return res;
}

export async function GET(req: NextRequest) {
  return enter(req, req.nextUrl.searchParams.get('key'));
}

export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  const key = form?.get('key');
  return enter(req, typeof key === 'string' ? key.trim() : null);
}
