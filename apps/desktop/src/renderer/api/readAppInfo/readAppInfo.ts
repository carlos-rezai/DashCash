import type { AppInfo } from '@dashcash/contract';
import '../../types/dashcashBridge/dashcashBridge.ts';

// Asks the Bridge for the App info. The caller handles a rejection.
export function readAppInfo(): Promise<AppInfo> {
  return window.dashcash.invoke('app:info', undefined);
}
