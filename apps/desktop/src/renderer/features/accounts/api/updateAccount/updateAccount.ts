import type { AccountUpdate } from '@dashcash/contract';
import '../../../../types/dashcashBridge/dashcashBridge.ts';

// Asks the Bridge to store the changes to an account. The caller handles a
// rejection.
export function updateAccount(update: AccountUpdate): Promise<undefined> {
  return window.dashcash.invoke('accounts:update', update);
}
