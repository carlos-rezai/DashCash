// The prototype's store.js MONTHS, in calendar order.
export const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

// A day as "26 Oct 2026": the day of the month without a leading zero, the
// English short month and the year.
export function formatDay(day: Date): string {
  return [day.getDate(), MONTHS[day.getMonth()], day.getFullYear()].join(' ');
}
