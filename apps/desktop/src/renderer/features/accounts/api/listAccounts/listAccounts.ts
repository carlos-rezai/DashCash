import type { Account } from '@dashcash/contract';
import '../../../../types/dashcashBridge/dashcashBridge.ts';

// Asks the Bridge for the accounts. The caller handles a rejection.
export function listAccounts(): Promise<Account[]> {
  return window.dashcash.invoke('accounts:list', undefined);
}
