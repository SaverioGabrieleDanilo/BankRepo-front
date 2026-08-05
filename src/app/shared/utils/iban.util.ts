/**
 * Masks an IBAN showing only the last 4 digits.
 * e.g. "IT60X0542811101000000123456" → "••••2345"
 */
export function maskIban(iban: string): string {
  if (!iban) return '';
  const clean = iban.replace(/\s+/g, '');
  return clean.length <= 4 ? clean : `••••${clean.slice(-4)}`;
}

/**
 * Validates an Italian IBAN syntax and Modulo 97 checksum.
 */
export function validateItalianIban(iban: string): boolean {
  if (!iban) return false;

  const cleanIban = iban.replace(/\s/g, '').toUpperCase();

  const regex = /^IT\d{2}[A-Z]\d{10}[A-Z0-9]{12}$/;
  if (!regex.test(cleanIban)) return false;

  // ISO 7064 MOD97-10 checksum: move the first 4 chars (country + check digits)
  // to the end, then convert each letter to a number (A=10, B=11, ...) so the
  // whole thing becomes one big numeric string.
  const rearranged = cleanIban.substring(4) + cleanIban.substring(0, 4);
  let numericString = '';

  for (let i = 0; i < rearranged.length; i++) {
    const char = rearranged.charAt(i);
    if (char >= '0' && char <= '9') {
      numericString += char;
    } else {
      numericString += (char.charCodeAt(0) - 65 + 10).toString();
    }
  }

  try {
    // BigInt is required here: the numeric string can be 30+ digits, far past
    // Number's safe integer range, and mod 97 must stay exact.
    const ibanNumber = BigInt(numericString);
    return ibanNumber % 97n === 1n;
  } catch {
    return false;
  }
}
