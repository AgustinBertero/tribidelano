import { getEdition, getVotingStatus, isRevealed, listAllVotes, listCategories, listMembersPublic } from './repo';
import { tallyVotes } from './vote';

export function getResultsPayload() {
  const members = listMembersPublic();
  const byId = new Map(members.map((m) => [m.id, m]));
  const votes = listAllVotes();
  const categories = listCategories().map((c) => {
    const tally = tallyVotes(votes.filter((v) => v.categoryId === c.id));
    const rows = Object.entries(tally.counts)
      .map(([memberId, count]) => ({ member: byId.get(memberId)!, count }))
      .filter((r) => r.member)
      .sort((a, b) => b.count - a.count || a.member.name.localeCompare(b.member.name, 'es'));
    const winners = tally.winners.map((id) => byId.get(id)).filter((m): m is NonNullable<typeof m> => !!m);
    return {
      id: c.id,
      position: c.position,
      name: c.name,
      hint: c.hint,
      totalVotes: tally.total,
      winnerCount: tally.max,
      winners,
      rows,
    };
  });

  return {
    edition: getEdition(),
    status: getVotingStatus(),
    revealed: isRevealed(),
    categories,
  };
}
