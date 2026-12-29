import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { isImportCommit } from '@dashcash/contract';
import { planImport } from '../planImport/planImport.ts';
import { runInTransaction } from '../runInTransaction/runInTransaction.ts';

// Stores the Import of the request's file into its account, and a Transaction
// per New row, in file order: throws, writing nothing, unless the request
// passes isImportCommit and the file is a CSV without an Unreadable row. The
// rows are planned again here, never taken from the page.
export function commitImport(db: DatabaseSync, request: unknown): void {
  if (!isImportCommit(request)) {
    throw new TypeError('Refused an Import: a malformed request');
  }
  // Planned in the same transaction as the writes: what was planned still
  // holds when it is written.
  runInTransaction(db, () => {
    const plan = planImport(db, request);
    if (plan === null) {
      throw new Error('Refused an Import: the file is no CSV');
    }
    if (plan.unreadableLines.length > 0) {
      throw new Error('Refused an Import: a row is unreadable');
    }
    const importId = randomUUID();
    db.prepare(
      `INSERT INTO imports (id, account_id, file_name, imported_day)
       VALUES (?, ?, ?, ?)`,
    ).run(importId, request.accountId, request.file.name, request.today);
    const insertTransaction = db.prepare(
      `INSERT INTO transactions
         (id, account_id, import_id, day, cents, merchant, purpose)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const { day, cents, merchant, purpose } of plan.newRows) {
      insertTransaction.run(
        randomUUID(),
        request.accountId,
        importId,
        day,
        cents,
        merchant,
        purpose,
      );
    }
  });
}
