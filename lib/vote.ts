import type { Category, Pick } from './types';

export function validateBallot(
  picks: Pick[],
  categories: Category[],
  memberIds: Set<string>,
  voterId: string,
): string | null {
  if (!Array.isArray(picks) || picks.length !== categories.length) {
    return 'Faltan categorías por votar.';
  }
  const seen = new Set<string>();
  const validCategories = new Set(categories.map((c) => c.id));
  for (const p of picks) {
    if (!p || typeof p.categoryId !== 'string' || typeof p.votedFor !== 'string') {
      return 'Boleta inválida.';
    }
    if (!validCategories.has(p.categoryId)) return 'Categoría inválida.';
    if (seen.has(p.categoryId)) return 'Categoría repetida.';
    seen.add(p.categoryId);
    if (p.votedFor === voterId) return 'No podés votarte a vos mismo.';
    if (!memberIds.has(p.votedFor)) return 'Candidato inválido.';
  }
  return null;
}

export type Tally = {
  counts: Record<string, number>;
  total: number;
  max: number;
  winners: string[];
};

export function tallyVotes(votes: Array<{ votedFor: string }>): Tally {
  const counts: Record<string, number> = {};
  for (const v of votes) {
    counts[v.votedFor] = (counts[v.votedFor] ?? 0) + 1;
  }
  let max = 0;
  for (const id of Object.keys(counts)) max = Math.max(max, counts[id]);
  const winners = max > 0 ? Object.keys(counts).filter((id) => counts[id] === max) : [];
  return { counts, total: votes.length, max, winners };
}
