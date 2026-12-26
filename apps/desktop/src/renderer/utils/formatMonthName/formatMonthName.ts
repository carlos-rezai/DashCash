import { MONTHS } from '../formatDay/formatDay.ts';

// The English name of a day's month: in full ("September"), or short ("Oct") as
// formatDay writes it.
export function formatMonthName(
  day: Date,
  form: 'long' | 'short' = 'long',
): string {
  if (form === 'short') {
    return MONTHS[day.getMonth()] ?? '';
  }
  return day.toLocaleDateString('en-GB', { month: 'long' });
}
