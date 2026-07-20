/** "Mario Rossi" -> "MR" — usata per gli avatar a iniziali nelle pagine employee. */
export function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  return parts.slice(0, 2).map((p) => p.charAt(0).toUpperCase()).join('');
}
