import type { ImportPreview, ImportRequest } from '@dashcash/contract';
import '../../../../types/dashcashBridge/dashcashBridge.ts';

// Asks the Bridge what importing the file would do. The caller handles a
// rejection.
export function previewImport(
  request: ImportRequest,
): Promise<ImportPreview | null> {
  return window.dashcash.invoke('import:preview', request);
}
