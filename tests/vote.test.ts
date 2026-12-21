import { describe, expect, it } from 'vitest';
import { tallyVotes, validateBallot } from '../lib/vote';
import type { Category } from '../lib/types';

const categories: Category[] = [
  { id: 'c1', position: 1, name: 'Categoría 1', hint: '' },
  { id: 'c2', position: 2, name: 'Categoría 2', hint: '' },
];
const ids = new Set(['m1', 'm2', 'm3']);

describe('validateBallot', () => {
  it('acepta una boleta completa válida', () => {
    expect(
      validateBallot(
        [
          { categoryId: 'c1', votedFor: 'm2' },
          { categoryId: 'c2', votedFor: 'm3' },
        ],
        categories,
        ids,
        'm1',
      ),
    ).toBeNull();
  });

  it('rechaza autovoto', () => {
    expect(
      validateBallot(
        [
          { categoryId: 'c1', votedFor: 'm1' },
          { categoryId: 'c2', votedFor: 'm2' },
        ],
        categories,
        ids,
        'm1',
      ),
    ).toMatch(/vos mismo/);
  });

  it('rechaza categorías faltantes', () => {
    expect(validateBallot([{ categoryId: 'c1', votedFor: 'm2' }], categories, ids, 'm1')).toMatch(/Faltan/);
  });

  it('rechaza candidato inválido', () => {
    expect(
      validateBallot(
        [
          { categoryId: 'c1', votedFor: 'm9' },
          { categoryId: 'c2', votedFor: 'm2' },
        ],
        categories,
        ids,
        'm1',
      ),
    ).toMatch(/Candidato/);
  });

  it('rechaza categoría repetida', () => {
    expect(
      validateBallot(
        [
          { categoryId: 'c1', votedFor: 'm2' },
          { categoryId: 'c1', votedFor: 'm3' },
        ],
        categories,
        ids,
        'm1',
      ),
    ).toMatch(/repetida/);
  });
});

describe('tallyVotes', () => {
  it('cuenta votos y marca un único ganador', () => {
    const t = tallyVotes([{ votedFor: 'm2' }, { votedFor: 'm2' }, { votedFor: 'm3' }]);
    expect(t.max).toBe(2);
    expect(t.winners).toEqual(['m2']);
    expect(t.total).toBe(3);
  });

  it('marca empate', () => {
    const t = tallyVotes([{ votedFor: 'm2' }, { votedFor: 'm3' }]);
    expect(t.max).toBe(1);
    expect(new Set(t.winners)).toEqual(new Set(['m2', 'm3']));
  });

  it('sin votos no hay ganador', () => {
    const t = tallyVotes([]);
    expect(t.total).toBe(0);
    expect(t.winners).toEqual([]);
  });
});
