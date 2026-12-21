/**
 * Envía un texto por WhatsApp usando Evolution API.
 * Variables: EVOLUTION_URL (ej. http://evolution-api:8080),
 *            EVOLUTION_API_KEY, EVOLUTION_INSTANCE (ej. tribilines).
 */
export async function sendWhatsAppText(number: string, text: string): Promise<void> {
  const base = (process.env.EVOLUTION_URL || 'http://evolution-api:8080').replace(/\/+$/, '');
  const key = process.env.EVOLUTION_API_KEY || '';
  const instance = process.env.EVOLUTION_INSTANCE || 'tribilines';
  if (!key) throw new Error('Falta EVOLUTION_API_KEY');

  const res = await fetch(`${base}/message/sendText/${encodeURIComponent(instance)}`, {
    method: 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ number, text }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Evolution respondió ${res.status}: ${body.slice(0, 200)}`);
  }
}

export function otpMessage(code: string): string {
  return `Los Tribilines 2026: tu código para votar es ${code}. Vence en 5 minutos. No lo compartas.`;
}
