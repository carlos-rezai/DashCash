import type { DatabaseSync } from 'node:sqlite';
import {
  type ImportDetection,
  isImportDetectionRequest,
} from '@dashcash/contract';
import { readImportFile } from '../readImportFile/readImportFile.ts';

// The Bank detection of the file, for the page; null when the file is no CSV. A
// request that fails its guard throws. It writes nothing.
export function detectImport(
  db: DatabaseSync,
  request: unknown,
): ImportDetection | null {
  if (!isImportDetectionRequest(request)) {
    throw new TypeError('Refused a Bank detection: a malformed request');
  }
  const file = readImportFile(db, request.file.content);
  if (file === null) return null;
  return {
    profileName: file.profile?.name ?? null,
    accountId: file.lastAccountId,
  };
}
