/**
 * Escapes a value for safe inclusion in a CSV cell.
 * Wraps in double-quotes if the value contains comma, double-quote, or newline.
 */
export function csvEscape(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Builds a CSV string from headers and rows, then triggers a browser download.
 */
export function downloadCsv(
  headers: string[],
  rows: string[][],
  filename: string,
): void {
  const lines = [headers, ...rows]
    .map((row) => row.map(csvEscape).join(','))
    .join('\r\n');

  const blob = new Blob(['\uFEFF' + lines], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
