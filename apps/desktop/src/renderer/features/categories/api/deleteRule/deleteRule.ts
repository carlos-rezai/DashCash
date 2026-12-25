import '../../../../types/dashcashBridge/dashcashBridge.ts';

// Asks the Bridge to delete a rule. The caller handles a rejection.
export function deleteRule(id: string): Promise<undefined> {
  return window.dashcash.invoke('rules:delete', { id });
}
