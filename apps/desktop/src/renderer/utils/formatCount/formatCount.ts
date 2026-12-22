const GERMAN_NUMBER = new Intl.NumberFormat('de-DE');

// A count as "1.234": a whole number with German grouping.
export function formatCount(count: number): string {
  return GERMAN_NUMBER.format(count);
}
