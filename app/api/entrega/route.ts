import { NextResponse } from 'next/server';
import { getResultsPayload } from '@/lib/results';
import { isAdmin } from '@/lib/session';

export const dynamic = 'force-dynamic';

/**
 * Datos para el Modo entrega en la TV: sin contraseña (acceso por link).
 * El acta pública (/api/results) sigue protegida hasta revelar.
 * `canAdmin` indica si la sesión actual es de administración, para
 * mostrar solo a quien corresponde los botones de cerrar/publicar.
 */
export async function GET() {
  const payload = getResultsPayload();
  return NextResponse.json({ ...payload, canAdmin: await isAdmin() });
}
