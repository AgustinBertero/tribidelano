/**
 * Normaliza un teléfono a dígitos y lo compara contra los números guardados.
 * Acepta formatos argentinos con/sin 0, 15, 54 y 9, y números del exterior
 * (ej. España) escritos con o sin código de país.
 */
export function normalizePhone(input: string): string {
  let digits = String(input ?? '').replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  // Prefijo de larga distancia local argentino (0 385...)
  if (digits.startsWith('0') && !digits.startsWith('00')) {
    digits = digits.replace(/^0+(?=\d{9,})/, '');
  }
  return digits;
}

export function matchesPhone(stored: string, input: string): boolean {
  const a = normalizePhone(stored);
  const b = normalizePhone(input);
  if (!a || !b) return false;
  if (a === b) return true;
  if (b.length >= 8 && a.endsWith(b)) return true;
  if (a.length >= 8 && b.endsWith(a)) return true;
  return false;
}

export function findMemberByPhone<T extends { phone: string }>(members: T[], input: string): T | null {
  const matches = members.filter((m) => matchesPhone(m.phone, input));
  return matches.length === 1 ? matches[0] : null;
}
