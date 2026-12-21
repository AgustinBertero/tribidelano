import { NextResponse } from 'next/server';
import {
  getEdition,
  getVotingStatus,
  isRevealed,
  listAllVotes,
  listCategories,
  listMembersPublic,
} from '@/lib/repo';
import { tallyVotes } from '@/lib/vote';
import { isAdmin } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function GET() {
  const admin = await isAdmin();
  const revealed = isRevealed();
  if (!revealed && !admin) {
    return NextResponse.json({ error: 'Los resultados todavía no se revelaron.' }, { status: 403 });
  }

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

  return NextResponse.json({
    edition: getEdition(),
    status: getVotingStatus(),
    revealed,
    categories,
  });
}
