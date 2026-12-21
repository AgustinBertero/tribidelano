import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { dataDir } from '@/lib/db';
import { getMemberById } from '@/lib/repo';
import { getMemberId, isAdmin } from '@/lib/session';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await isAdmin();
  const memberId = await getMemberId();
  if (!admin && !memberId) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  const { id } = await params;
  const member = getMemberById(id);
  if (!member?.avatarFile) {
    return new NextResponse('Sin foto', { status: 404 });
  }

  const file = path.basename(member.avatarFile);
  const full = path.join(dataDir(), 'avatars', file);
  if (!fs.existsSync(full)) {
    return new NextResponse('Sin foto', { status: 404 });
  }

  const data = fs.readFileSync(full);
  return new NextResponse(new Uint8Array(data), {
    status: 200,
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'private, max-age=3600',
    },
  });
}
