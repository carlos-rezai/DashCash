import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { isImportCommit } from '@dashcash/contract';
import type { ColumnMapping } from '@dashcash/domain/import/columnMapping/columnMapping';
import { computeImportCorrections } from '@dashcash/domain/import/computeImportCorrections/computeImportCorrections';
import {
  type ImportPlan,
  planImport,
  readAccount,
  readCorrections,
} from '../planImport/planImport.ts';
import { runInTransaction } from '../runInTransaction/runInTransaction.ts';

// Field by field: the order in which a mapping's fields come says nothing.
const isSameMapping = (saved: ColumnMapping, used: ColumnMapping) =>
  (Object.keys(saved) as (keyof ColumnMapping)[]).every(
    (field) => saved[field] === used[field],
  );

// Saves what the plan's file tells about its bank: a New bank format becomes a
// Bank profile named after the account, and a known bank's profile takes another
// mapping, keeping its id, name and Header row.
function saveBankProfile(
  db: DatabaseSync,
  { profile, columns, mapping }: ImportPlan,
  accountId: string,
): void {
  if (profile === null) {
    db.prepare(
      `INSERT INTO bank_profiles (id, name, columns, mapping)
       SELECT ?, name, ?, ? FROM accounts WHERE id = ?`,
    ).run(
      randomUUID(),
      JSON.stringify(columns),
      JSON.stringify(mapping),
      accountId,
    );
  } else if (!isSameMapping(profile.mapping, mapping)) {
    db.prepare('UPDATE bank_profiles SET mapping = ? WHERE id = ?').run(
      JSON.stringify(mapping),
      profile.id,
    );
  }
}

// Adds the Balance corrections, dated on the corrected days, that keep a
// corrected balance right when the New rows explain it.
function keepCorrectedBalance(
  db: DatabaseSync,
  { newRows }: ImportPlan,
  accountId: string,
): void {
  const insertCorrection = db.prepare(
    'INSERT INTO balance_corrections (account_id, day, cents) VALUES (?, ?, ?)',
  );
  const added = computeImportCorrections(
    readAccount(db, accountId),
    readCorrections(db, accountId),
    newRows,
  );
  for (const { day, cents } of added) {
    insertCorrection.run(accountId, day, cents);
  }
}

// Stores the Import of the request's file into its account, a Transaction per
// New row, in file order, the Balance corrections that keep a corrected balance,
// and the Bank profile of its bank: throws, writing nothing, unless the request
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
    keepCorrectedBalance(db, plan, request.accountId);
    saveBankProfile(db, plan, request.accountId);
  });
}
