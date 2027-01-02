import type { DatabaseSync } from 'node:sqlite';
import { type ImportPreview, isImportRequest } from '@dashcash/contract';
import { planImport } from '../planImport/planImport.ts';

// The Import preview of the file, for the page; null when the file is no CSV. A
// request that fails its guard throws. It writes nothing. Each field is named
// here: the rows and the rest of the Import plan stay in main.
export function previewImport(
  db: DatabaseSync,
  request: unknown,
): ImportPreview | null {
  if (!isImportRequest(request)) {
    throw new TypeError('Refused an Import preview: a malformed request');
  }
  const plan = planImport(db, request);
  if (plan === null) return null;
  return {
    columns: plan.columns,
    firstRow: plan.firstRow,
    profileName: plan.profile?.name ?? null,
    mapping: plan.mapping,
    rowCount: plan.rowCount,
    unreadableLines: plan.unreadableLines,
    pendingCount: plan.pendingCount,
    period: plan.period,
    newCount: plan.newRows.length,
    duplicates: plan.duplicates.map(
      ({ place, day, cents, merchant, purpose }) => ({
        place,
        day,
        cents,
        merchant,
        purpose,
      }),
    ),
    skippedCount: plan.skippedCount,
    totalSpending: plan.totalSpending,
    balanceCheck: plan.balanceCheck,
    months: plan.months,
  };
}
