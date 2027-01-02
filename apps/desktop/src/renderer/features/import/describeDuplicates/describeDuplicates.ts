import { describeCount } from '../../../utils/describeCount/describeCount.ts';
import { formatCount } from '../../../utils/formatCount/formatCount.ts';

// How many Duplicates the file holds and how many of them are Kept duplicates,
// as the Summary step and the done card say it: without a full stop.
export function describeDuplicates(
  foundCount: number,
  keptCount: number,
): string {
  const found = describeCount(foundCount, 'duplicate', 'duplicates');
  return `${found} found · ${formatCount(keptCount)} imported anyway`;
}
