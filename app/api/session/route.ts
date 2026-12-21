import { NextResponse } from 'next/server';
import { getMemberById, getVotingStatus, isRevealed, publicMember } from '@/lib/repo';
import { getMemberId } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function GET() {
  const memberId = await getMemberId();
  const member = memberId ? getMemberById(memberId) : null;
  return NextResponse.json({
    member: member ? publicMember(member) : null,
    status: getVotingStatus(),
    revealed: isRevealed(),
  });
}
