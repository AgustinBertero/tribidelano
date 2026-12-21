import { describe, expect, it } from 'vitest';
import { findMemberByPhone, matchesPhone, normalizePhone } from '../lib/phone';

const members = [
  { id: 'a', phone: '5493855891020' },
  { id: 'b', phone: '5493855889458' },
  { id: 'c', phone: '34600735053' },
];

describe('normalizePhone', () => {
  it('deja solo dígitos', () => {
    expect(normalizePhone('+54 9 385 589-1020')).toBe('5493855891020');
  });

  it('saca el 0 inicial de larga distancia', () => {
    expect(normalizePhone('0385 589-1020')).toBe('3855891020');
  });

  it('saca 00 internacional', () => {
    expect(normalizePhone('0054 9 385 589 1020')).toBe('5493855891020');
  });
});

describe('matchesPhone', () => {
  it('acepta el número local de 10 dígitos', () => {
    expect(matchesPhone('5493855891020', '3855891020')).toBe(true);
  });
  it('acepta con 0 inicial', () => {
    expect(matchesPhone('5493855891020', '0385 589 1020')).toBe(true);
  });
  it('acepta E.164 con +54 9', () => {
    expect(matchesPhone('5493855891020', '+54 9 385 589 1020')).toBe(true);
  });
  it('acepta número de España sin código', () => {
    expect(matchesPhone('34600735053', '600735053')).toBe(true);
  });
  it('rechaza otro número', () => {
    expect(matchesPhone('5493855891020', '3855891021')).toBe(false);
  });
  it('rechaza un número demasiado corto', () => {
    expect(matchesPhone('5493855891020', '5891020')).toBe(false);
  });
});

describe('findMemberByPhone', () => {
  it('encuentra al integrante correcto', () => {
    expect(findMemberByPhone(members, '385 589 1020')?.id).toBe('a');
  });
  it('devuelve null si no existe', () => {
    expect(findMemberByPhone(members, '385 000 0000')).toBeNull();
  });
});
