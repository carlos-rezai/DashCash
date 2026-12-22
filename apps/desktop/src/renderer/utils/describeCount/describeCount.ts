import { formatCount } from '../formatCount/formatCount.ts';

// A count and its word, as "1 rule" or "1.234 transactions": the singular for
// exactly 1, the plural for every other count.
export function describeCount(
  count: number,
  one: string,
  many: string,
): string {
  return `${formatCount(count)} ${count === 1 ? one : many}`;
}
