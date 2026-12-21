import '../../../../types/dashcashBridge/dashcashBridge.ts';

// Asks the Bridge to delete an account. The caller handles a rejection.
export function deleteAccount(id: string): Promise<undefined> {
  return window.dashcash.invoke('accounts:delete', { id });
}
