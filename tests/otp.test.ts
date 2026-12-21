import { describe, expect, it } from 'vitest';
import { generateOtpCode, hashOtp, normalizeOtpInput, verifyOtpHash } from '../lib/otp';

describe('OTP', () => {
  it('genera códigos de 6 dígitos', () => {
    for (let i = 0; i < 20; i++) expect(generateOtpCode()).toMatch(/^\d{6}$/);
  });

  it('hashea y verifica el código correcto', () => {
    const h = hashOtp('m01', '123456', 'secreto');
    expect(verifyOtpHash('m01', '123456', h, 'secreto')).toBe(true);
  });

  it('rechaza código incorrecto, otro integrante u otro secreto', () => {
    const h = hashOtp('m01', '123456', 'secreto');
    expect(verifyOtpHash('m01', '123457', h, 'secreto')).toBe(false);
    expect(verifyOtpHash('m02', '123456', h, 'secreto')).toBe(false);
    expect(verifyOtpHash('m01', '123456', h, 'otro')).toBe(false);
  });

  it('normaliza la entrada a 6 dígitos', () => {
    expect(normalizeOtpInput(' 12-34 56abc')).toBe('123456');
    expect(normalizeOtpInput('123456789')).toBe('123456');
  });
});
