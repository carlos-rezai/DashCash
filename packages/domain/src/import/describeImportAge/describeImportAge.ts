const MS_PER_DAY = 86_400_000;

// How long ago the Last import was, both days as `YYYY-MM-DD`. Date.parse reads
// such a day as midnight in UTC, so a change of the clocks adds or loses none.
export function describeImportAge(lastImport: string, today: string): string {
  const days = (Date.parse(today) - Date.parse(lastImport)) / MS_PER_DAY;
  // A day after Today is left by a clock set back.
  if (days <= 0) {
    return 'today';
  }
  return days === 1 ? 'yesterday' : `${String(days)} days ago`;
}
