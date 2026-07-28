const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/**
 * Parses a 'DD/MM/YYYY' date string into a Date object.
 */
export function parseTxDate(dateStr: string): Date {
  const parts = dateStr.split('/');
  if (parts.length === 3) {
    return new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]));
  }
  return new Date(dateStr);
}

/**
 * Returns a human-readable date label: "Today", "Yesterday", or "12 September".
 */
export function dateLabel(dateStr: string): string {
  const d = parseTxDate(dateStr);
  const dCompare = new Date(d);
  dCompare.setHours(0, 0, 0, 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (dCompare.getTime() === today.getTime()) return 'Today';
  if (dCompare.getTime() === yesterday.getTime()) return 'Yesterday';
  return `${d.getDate()} ${MONTH_NAMES[d.getMonth()]}`;
}

/**
 * Calculates usage percentage, capped at 100.
 */
export function usagePercent(used: number, limit: number): number {
  if (limit <= 0) return 0;
  return Math.min(100, Math.round((used / limit) * 100));
}
