/**
 * Extracts up to 2 initials from a full name.
 * e.g. "Mario Rossi" → "MR"
 */
export function initialsOf(fullName: string): string {
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');
}
