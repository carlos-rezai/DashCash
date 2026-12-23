import type { CategoryMerge } from '@dashcash/contract';
import '../../../../types/dashcashBridge/dashcashBridge.ts';

// Asks the Bridge to merge the category into its replacement. The caller
// handles a rejection.
export function mergeCategory(merge: CategoryMerge): Promise<undefined> {
  return window.dashcash.invoke('categories:merge', merge);
}
