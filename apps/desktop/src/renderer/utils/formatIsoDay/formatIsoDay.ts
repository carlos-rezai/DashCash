function pad(value: number, length: number): string {
  return String(value).padStart(length, '0');
}

// A day as "2026-10-26" (YYYY-MM-DD), from its local date parts.
export function formatIsoDay(day: Date): string {
  return [
    pad(day.getFullYear(), 4),
    pad(day.getMonth() + 1, 2),
    pad(day.getDate(), 2),
  ].join('-');
}
