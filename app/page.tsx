import { redirect } from 'next/navigation';
import LoginForm from '@/components/LoginForm';
import { getMemberId } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const memberId = await getMemberId();
  if (memberId) redirect('/votar');
  return <LoginForm />;
}
