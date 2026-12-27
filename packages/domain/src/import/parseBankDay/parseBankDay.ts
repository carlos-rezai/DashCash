// With full stops a day or a month may have one digit (design log C9).
const DOTTED_DAY = /^(?<day>\d{1,2})\.(?<month>\d{1,2})\.(?<year>\d{4}|\d{2})$/;
const ISO_DAY = /^(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})$/;

type DayParts = { year: string; month: string; day: string };

// The day a bank writes, as `YYYY-MM-DD`, or null for a text that is none.
export function parseBankDay(text: string): string | null {
  const written = text.trim();
  const match = DOTTED_DAY.exec(written) ?? ISO_DAY.exec(written);
  if (match === null) {
    return null;
  }
  const { year, month, day } = match.groups as DayParts;
  // A year of two digits is always 20xx.
  const iso = `${year.padStart(4, '20')}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;

  // Read in UTC, so neither the clock nor the local time zone plays a part. A
  // day the calendar lacks is no date, or rolls over into another one.
  const date = new Date(`${iso}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso)
    ? iso
    : null;
}
