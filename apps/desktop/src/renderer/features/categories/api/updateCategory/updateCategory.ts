import type { CategoryUpdate } from '@dashcash/contract';
import '../../../../types/dashcashBridge/dashcashBridge.ts';

// Asks the Bridge to store the rename. The caller handles a rejection.
export function updateCategory(update: CategoryUpdate): Promise<undefined> {
  return window.dashcash.invoke('categories:update', update);
}
