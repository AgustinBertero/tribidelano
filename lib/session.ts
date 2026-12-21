import { cookies } from 'next/headers';
import { verifyToken } from './auth';

export const MEMBER_COOKIE = 'tb_member';
export const ADMIN_COOKIE = 'tb_admin';

export function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error('Falta SESSION_SECRET en el entorno');
  return secret;
}

export function secureCookies(): boolean {
  if (process.env.COOKIE_SECURE === 'false') return false;
  if (process.env.COOKIE_SECURE === 'true') return true;
  return process.env.NODE_ENV === 'production';
}

export async function getMemberId(): Promise<string | null> {
  const store = await cookies();
  const raw = store.get(MEMBER_COOKIE)?.value;
  const payload = verifyToken<{ mid?: string }>(raw, getSessionSecret());
  return typeof payload?.mid === 'string' ? payload.mid : null;
}

export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  const raw = store.get(ADMIN_COOKIE)?.value;
  const payload = verifyToken<{ role?: string }>(raw, getSessionSecret());
  return payload?.role === 'admin';
}

export function memberCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: secureCookies(),
    path: '/',
    maxAge: 60 * 60 * 24 * 45,
  };
}

export function adminCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: secureCookies(),
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  };
}
