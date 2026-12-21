import { NextResponse } from 'next/server';
import {
  getEdition,
  getGroupName,
  getSubmittedMemberIds,
  getVotingStatus,
  isRevealed,
  listMembersDb,
} from '@/lib/repo';

export const dynamic = 'force-dynamic';

export async function GET() {
  const total = listMembersDb().length;
  const voted = getSubmittedMemberIds().length;
  return NextResponse.json({
    edition: getEdition(),
    groupName: getGroupName(),
    status: getVotingStatus(),
    revealed: isRevealed(),
    voted,
    total,
  });
}
