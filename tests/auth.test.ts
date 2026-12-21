import { describe, expect, it } from 'vitest';
import { signToken, verifyToken } from '../lib/auth';

describe('tokens firmados', () => {
  it('firma y verifica un payload', () => {
    const t = signToken({ mid: 'm01' }, 'secreto');
    expect(verifyToken<{ mid: string }>(t, 'secreto')?.mid).toBe('m01');
  });

  it('rechaza firma alterada', () => {
    const t = signToken({ mid: 'm01' }, 'secreto');
    expect(verifyToken(t + 'x', 'secreto')).toBeNull();
  });

  it('rechaza secreto distinto', () => {
    const t = signToken({ mid: 'm01' }, 'secreto');
    expect(verifyToken(t, 'otro')).toBeNull();
  });

  it('rechaza token vacío o basura', () => {
    expect(verifyToken('', 'secreto')).toBeNull();
    expect(verifyToken('no-es-un-token', 'secreto')).toBeNull();
  });
});
