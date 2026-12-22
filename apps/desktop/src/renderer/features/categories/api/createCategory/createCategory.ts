import type { CategoryDraft } from '@dashcash/contract';
import '../../../../types/dashcashBridge/dashcashBridge.ts';

// Asks the Bridge to store the category. The caller handles a rejection.
export function createCategory(draft: CategoryDraft): Promise<undefined> {
  return window.dashcash.invoke('categories:create', draft);
}
