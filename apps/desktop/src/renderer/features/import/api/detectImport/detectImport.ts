import type {
  ImportDetection,
  ImportDetectionRequest,
} from '@dashcash/contract';
import '../../../../types/dashcashBridge/dashcashBridge.ts';

// Asks the Bridge which bank the file is of and which account that selects. The
// caller handles a rejection.
export function detectImport(
  request: ImportDetectionRequest,
): Promise<ImportDetection | null> {
  return window.dashcash.invoke('import:detect', request);
}
