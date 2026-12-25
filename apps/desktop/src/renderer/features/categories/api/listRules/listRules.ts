import type { Rule } from '@dashcash/contract';
import '../../../../types/dashcashBridge/dashcashBridge.ts';

// Asks the Bridge for the rules. The caller handles a rejection.
export function listRules(): Promise<Rule[]> {
  return window.dashcash.invoke('rules:list', undefined);
}
