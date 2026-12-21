import { NextResponse } from 'next/server';
import { signToken } from '@/lib/auth';
import {
  deleteOtpsForMember,
  getLatestOtp,
  incrementOtpAttempts,
  listMembersDb,
  publicMember,
} from '@/lib/repo';
import { findMemberByPhone } from '@/lib/phone';
import { OTP_MAX_ATTEMPTS, normalizeOtpInput, verifyOtpHash } from '@/lib/otp';
import { MEMBER_COOKIE, getSessionSecret, memberCookieOptions } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  let body: { phone?: unknown; code?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    /* cuerpo inválido */
  }
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const code = typeof body.code === 'string' ? normalizeOtpInput(body.code) : '';
  if (!phone || code.length !== 6) {
    return NextResponse.json({ error: 'Código inválido.' }, { status: 400 });
  }

  const member = findMemberByPhone(listMembersDb(), phone);
  if (!member) {
    return NextResponse.json({ error: 'Ese número no está en la lista del grupo.' }, { status: 401 });
  }

  const otp = getLatestOtp(member.id);
  if (!otp) {
    return NextResponse.json({ error: 'Pedí un código nuevo.' }, { status: 400 });
  }
  if (Date.now() > otp.expiresAt) {
    deleteOtpsForMember(member.id);
    return NextResponse.json({ error: 'El código venció. Pedí uno nuevo.' }, { status: 400 });
  }
  if (otp.attempts >= OTP_MAX_ATTEMPTS) {
    deleteOtpsForMember(member.id);
    return NextResponse.json({ error: 'Demasiados intentos. Pedí un código nuevo.' }, { status: 429 });
  }

  if (!verifyOtpHash(member.id, code, otp.codeHash, getSessionSecret())) {
    incrementOtpAttempts(otp.id);
    return NextResponse.json({ error: 'Código incorrecto.' }, { status: 401 });
  }

  deleteOtpsForMember(member.id);
  const token = signToken({ mid: member.id }, getSessionSecret());
  const res = NextResponse.json({ ok: true, member: publicMember(member) });
  res.cookies.set(MEMBER_COOKIE, token, memberCookieOptions());
  return res;
}
