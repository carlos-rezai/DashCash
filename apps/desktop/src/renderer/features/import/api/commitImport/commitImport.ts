import type { ImportCommit } from '@dashcash/contract';
import '../../../../types/dashcashBridge/dashcashBridge.ts';

// Asks the Bridge to store the Import. The caller handles a rejection.
export function commitImport(request: ImportCommit): Promise<void> {
  return window.dashcash.invoke('import:commit', request);
}
