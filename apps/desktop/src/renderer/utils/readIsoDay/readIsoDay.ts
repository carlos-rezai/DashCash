// "2026-10-26" (YYYY-MM-DD) as that day at local midnight, the reverse of
// formatIsoDay. A date-time without a zone is local time; a date alone is UTC.
export function readIsoDay(text: string): Date {
  return new Date(`${text}T00:00`);
}
