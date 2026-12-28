import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  const res = NextResponse.redirect(new URL('/ops/intel', req.url), 303);
  res.cookies.set('ct_owner', '', { httpOnly: true, secure: true, sameSite: 'strict', path: '/ops', maxAge: 0 });
  return res;
}
