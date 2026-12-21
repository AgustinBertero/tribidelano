import { NextResponse } from 'next/server';
import {
  getBallot,
  getEdition,
  getMemberById,
  getVotingStatus,
  isRevealed,
  listCategories,
  listMembersDb,
  listMembersPublic,
  publicMember,
  saveBallot,
} from '@/lib/repo';
import { validateBallot } from '@/lib/vote';
import type { Pick } from '@/lib/types';
import { getMemberId } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function GET() {
  const memberId = await getMemberId();
  if (!memberId) return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  const me = getMemberById(memberId);
  if (!me) return NextResponse.json({ error: 'Sesión inválida.' }, { status: 401 });

  return NextResponse.json({
    edition: getEdition(),
    member: publicMember(me),
    status: getVotingStatus(),
    revealed: isRevealed(),
    categories: listCategories(),
    members: listMembersPublic(),
    ballot: getBallot(memberId),
  });
}

export async function PUT(req: Request) {
  const memberId = await getMemberId();
  if (!memberId) return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  const me = getMemberById(memberId);
  if (!me) return NextResponse.json({ error: 'Sesión inválida.' }, { status: 401 });
  if (getVotingStatus() !== 'open') {
    return NextResponse.json({ error: 'La votación está cerrada.' }, { status: 409 });
  }

  let body: { picks?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Boleta inválida.' }, { status: 400 });
  }

  const raw = Array.isArray(body.picks) ? body.picks : [];
  const picks: Pick[] = raw.map((p) => {
    const item = (p ?? {}) as { categoryId?: unknown; votedFor?: unknown };
    return {
      categoryId: typeof item.categoryId === 'string' ? item.categoryId : '',
      votedFor: typeof item.votedFor === 'string' ? item.votedFor : '',
    };
  });

  const ids = new Set(listMembersDb().map((m) => m.id));
  const error = validateBallot(picks, listCategories(), ids, memberId);
  if (error) return NextResponse.json({ error }, { status: 400 });

  const now = new Date().toISOString();
  saveBallot(memberId, picks, now);
  return NextResponse.json({ ok: true, submittedAt: now });
}
