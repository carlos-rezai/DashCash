import type { AccountDraft } from '@dashcash/contract';
import '../../../../types/dashcashBridge/dashcashBridge.ts';

// Asks the Bridge to store the account. The caller handles a rejection.
export function createAccount(draft: AccountDraft): Promise<undefined> {
  return window.dashcash.invoke('accounts:create', draft);
}
