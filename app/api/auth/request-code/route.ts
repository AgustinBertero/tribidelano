import { NextResponse } from 'next/server';
import { otpMessage, sendWhatsAppText } from '@/lib/evolution';
import {
  countOtpsSince,
  createOtp,
  deleteOtpsForMember,
  getLatestOtp,
  listMembersDb,
} from '@/lib/repo';
import { findMemberByPhone } from '@/lib/phone';
import {
  OTP_MAX_PER_WINDOW,
  OTP_RESEND_SECONDS,
  OTP_TTL_SECONDS,
  OTP_WINDOW_MS,
  generateOtpCode,
  hashOtp,
} from '@/lib/otp';
import { getSessionSecret } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  let body: { phone?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    /* cuerpo inválido */
  }
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  if (!phone) return NextResponse.json({ error: 'Ingresá tu número de teléfono.' }, { status: 400 });

  const member = findMemberByPhone(listMembersDb(), phone);
  if (!member) {
    return NextResponse.json({ error: 'Ese número no está en la lista del grupo.' }, { status: 401 });
  }

  const now = Date.now();
  const latest = getLatestOtp(member.id);
  if (latest && now - latest.createdAt < OTP_RESEND_SECONDS * 1000) {
    const retryAfter = Math.ceil((OTP_RESEND_SECONDS * 1000 - (now - latest.createdAt)) / 1000);
    return NextResponse.json(
      { error: `Esperá ${retryAfter} s antes de pedir otro código.`, retryAfter },
      { status: 429 },
    );
  }

  if (countOtpsSince(member.id, now - OTP_WINDOW_MS) >= OTP_MAX_PER_WINDOW) {
    return NextResponse.json(
      { error: 'Pediste demasiados códigos. Probá de nuevo en unos minutos.' },
      { status: 429 },
    );
  }

  const code = generateOtpCode();
  const hash = hashOtp(member.id, code, getSessionSecret());
  createOtp(member.id, hash, now, now + OTP_TTL_SECONDS * 1000);

  try {
    await sendWhatsAppText(member.phone, otpMessage(code));
  } catch (err) {
    console.error('No se pudo enviar el OTP por WhatsApp:', err);
    deleteOtpsForMember(member.id);
    return NextResponse.json(
      { error: 'No pudimos enviarte el código por WhatsApp. Probá de nuevo en un rato.' },
      { status: 502 },
    );
  }

  return NextResponse.json({
    ok: true,
    maskedPhone: `•••• ${member.phone.slice(-4)}`,
    resendAfter: OTP_RESEND_SECONDS,
  });
}
