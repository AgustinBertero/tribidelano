import { redirect } from 'next/navigation';
import BallotClient from '@/components/BallotClient';
import { getMemberId } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function VotarPage() {
  const memberId = await getMemberId();
  if (!memberId) redirect('/');
  return <BallotClient />;
}
