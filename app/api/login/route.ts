import { NextResponse } from 'next/server';
import { signToken } from '@/lib/auth';
import { findMemberByPhone } from '@/lib/phone';
import { listMembersDb, publicMember } from '@/lib/repo';
import { MEMBER_COOKIE, getSessionSecret, memberCookieOptions } from '@/lib/session';

export async function POST(req: Request) {
  let body: { phone?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    /* cuerpo inválido */
  }
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  if (!phone) {
    return NextResponse.json({ error: 'Ingresá tu número de teléfono.' }, { status: 400 });
  }
  const member = findMemberByPhone(listMembersDb(), phone);
  if (!member) {
    return NextResponse.json({ error: 'Ese número no está en la lista del grupo.' }, { status: 401 });
  }
  const token = signToken({ mid: member.id }, getSessionSecret());
  const res = NextResponse.json({ ok: true, member: publicMember(member) });
  res.cookies.set(MEMBER_COOKIE, token, memberCookieOptions());
  return res;
}
