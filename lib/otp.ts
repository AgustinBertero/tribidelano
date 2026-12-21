import crypto from 'node:crypto';

export const OTP_TTL_SECONDS = 5 * 60;
export const OTP_RESEND_SECONDS = 20;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_MAX_PER_WINDOW = 5;
export const OTP_WINDOW_MS = 10 * 60 * 1000;

export function generateOtpCode(): string {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
}

export function hashOtp(memberId: string, code: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(`${memberId}:${code}`).digest('hex');
}

export function verifyOtpHash(memberId: string, code: string, expectedHash: string, secret: string): boolean {
  const actual = Buffer.from(hashOtp(memberId, code, secret));
  const expected = Buffer.from(expectedHash);
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

/** Normaliza lo que tipea el usuario: solo dígitos, exactamente 6. */
export function normalizeOtpInput(input: string): string {
  return String(input ?? '').replace(/\D/g, '').slice(0, 6);
}
