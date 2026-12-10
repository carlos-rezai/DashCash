import type { UserSettings } from '@dashcash/contract';
import '../../types/dashcashBridge/dashcashBridge.ts';

// Asks the Bridge for the User settings. The caller handles a rejection.
export function readSettings(): Promise<UserSettings> {
  return window.dashcash.invoke('settings:read', undefined);
}
