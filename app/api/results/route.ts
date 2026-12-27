import { NextResponse } from 'next/server';
import { getResultsPayload } from '@/lib/results';
import { isRevealed } from '@/lib/repo';
import { isAdmin } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function GET() {
  const admin = await isAdmin();
  if (!isRevealed() && !admin) {
    return NextResponse.json({ error: 'Los resultados todavía no se revelaron.' }, { status: 403 });
  }
  return NextResponse.json(getResultsPayload());
}
