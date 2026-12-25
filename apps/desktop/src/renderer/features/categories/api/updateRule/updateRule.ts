import type { RuleUpdate } from '@dashcash/contract';
import '../../../../types/dashcashBridge/dashcashBridge.ts';

// Asks the Bridge to store the changed rule. The caller handles a rejection.
export function updateRule(update: RuleUpdate): Promise<undefined> {
  return window.dashcash.invoke('rules:update', update);
}
