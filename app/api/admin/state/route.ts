import { NextResponse } from 'next/server';
import {
  getEdition,
  getGroupName,
  getSubmittedMemberIds,
  getVotingStatus,
  isRevealed,
  listMembersDb,
  publicMember,
  setSetting,
} from '@/lib/repo';
import { isAdmin } from '@/lib/session';

export const dynamic = 'force-dynamic';

function adminState() {
  const submitted = new Set(getSubmittedMemberIds());
  const members = listMembersDb().map((m) => ({
    ...publicMember(m),
    voted: submitted.has(m.id),
  }));
  return {
    edition: getEdition(),
    groupName: getGroupName(),
    status: getVotingStatus(),
    revealed: isRevealed(),
    votedCount: members.filter((m) => m.voted).length,
    total: members.length,
    members,
  };
}

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  return NextResponse.json(adminState());
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });

  let body: { action?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    /* ignore */
  }
  const action = typeof body.action === 'string' ? body.action : '';

  if (action === 'open') {
    setSetting('voting_status', 'open');
    setSetting('results_revealed', '0');
  } else if (action === 'close') {
    setSetting('voting_status', 'closed');
  } else if (action === 'reveal') {
    if (getVotingStatus() !== 'closed') {
      return NextResponse.json({ error: 'Primero cerrá la votación.' }, { status: 409 });
    }
    setSetting('results_revealed', '1');
  } else if (action === 'hide') {
    setSetting('results_revealed', '0');
  } else {
    return NextResponse.json({ error: 'Acción inválida.' }, { status: 400 });
  }

  return NextResponse.json(adminState());
}
