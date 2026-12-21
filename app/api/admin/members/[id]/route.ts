import { NextResponse } from 'next/server';
import { updateMemberName } from '@/lib/repo';
import { isAdmin } from '@/lib/session';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  let body: { name?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    /* ignore */
  }
  const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
  if (name.length < 1 || name.length > 40) {
    return NextResponse.json({ error: 'El nombre debe tener entre 1 y 40 caracteres.' }, { status: 400 });
  }
  const { id } = await params;
  if (!updateMemberName(id, name)) {
    return NextResponse.json({ error: 'No existe el integrante.' }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
