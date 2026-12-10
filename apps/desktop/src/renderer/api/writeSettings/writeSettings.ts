import type { UserSettings } from '@dashcash/contract';
import '../../types/dashcashBridge/dashcashBridge.ts';

// Asks the Bridge to store User settings. The caller handles a rejection.
export function writeSettings(settings: UserSettings): Promise<undefined> {
  return window.dashcash.invoke('settings:write', settings);
}
