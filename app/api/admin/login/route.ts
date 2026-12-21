import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { signToken } from '@/lib/auth';
import { ADMIN_COOKIE, adminCookieOptions, getSessionSecret } from '@/lib/session';

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export async function POST(req: Request) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) {
    return NextResponse.json({ error: 'Falta configurar ADMIN_PASSWORD.' }, { status: 500 });
  }
  let body: { password?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    /* ignore */
  }
  const password = typeof body.password === 'string' ? body.password : '';
  if (!safeEqual(password, expected)) {
    return NextResponse.json({ error: 'Contraseña incorrecta.' }, { status: 401 });
  }
  const token = signToken({ role: 'admin' }, getSessionSecret());
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, token, adminCookieOptions());
  return res;
}
