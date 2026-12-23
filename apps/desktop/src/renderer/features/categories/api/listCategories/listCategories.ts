import type { Category } from '@dashcash/contract';
import '../../../../types/dashcashBridge/dashcashBridge.ts';

// Asks the Bridge for the categories. The caller handles a rejection.
export function listCategories(): Promise<Category[]> {
  return window.dashcash.invoke('categories:list', undefined);
}
