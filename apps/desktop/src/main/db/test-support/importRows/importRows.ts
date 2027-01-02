import type { DatabaseSync } from 'node:sqlite';
import type { Cents } from '@dashcash/domain/money/cents/cents';

// The `main/db` test harness for the rows of the import tables: stores and
// reads them directly, written around the modules under test. The rows are
// literals, never built from what is stored, so that a wrong value on either
// side fails a test. Their account is 'acc-invented-a', which a test stores
// first.

// An invented Bank profile: its Header row and Column mapping as JSON.
export const BANK_PROFILE_ROW = {
  id: 'profile-invented-a',
  name: 'Invented Giro',
  columns: '["Datum","Empfänger","Verwendungszweck","Betrag","Saldo"]',
  mapping: '{"date":0,"amount":3,"merchant":1,"purpose":2,"balance":4}',
};

// An invented Import, and its two Transactions: one spent, one earned.
export const IMPORT_ROW = {
  id: 'import-invented-a',
  account_id: 'acc-invented-a',
  file_name: 'invented-october.csv',
  imported_day: '2026-10-26',
};

export const GROCERY_TRANSACTION_ROW = {
  id: 'transaction-invented-b',
  account_id: 'acc-invented-a',
  import_id: 'import-invented-a',
  day: '2026-10-24',
  cents: -4_210,
  merchant: 'Invented Grocery 12 GmbH',
  purpose: 'Invented  purchase 0815',
};

export const WAGES_TRANSACTION_ROW = {
  id: 'transaction-invented-a',
  account_id: 'acc-invented-a',
  import_id: 'import-invented-a',
  day: '2026-10-01',
  cents: 250_000,
  merchant: 'Invented Employer AG',
  purpose: 'Invented wages October',
};

// Stores a Bank profile. The Header row and the Column mapping are the text to
// store; as in the two functions below, no value is checked here, so a test
// can store one the app would refuse.
export function storeBankProfile(
  db: DatabaseSync,
  id: string,
  name: string,
  columns: string,
  mapping: string,
): void {
  db.prepare(
    'INSERT INTO bank_profiles (id, name, columns, mapping) VALUES (?, ?, ?, ?)',
  ).run(id, name, columns, mapping);
}

// Stores the last account of a stored Bank profile.
export function storeLastAccount(
  db: DatabaseSync,
  profileId: string,
  accountId: string,
): void {
  db.prepare('UPDATE bank_profiles SET last_account_id = ? WHERE id = ?').run(
    accountId,
    profileId,
  );
}

// Stores an Import, by default of invented-october.csv on 26 October 2026.
export function storeImport(
  db: DatabaseSync,
  id: string,
  accountId: string,
  fileName = 'invented-october.csv',
  importedDay = '2026-10-26',
): void {
  db.prepare(
    'INSERT INTO imports (id, account_id, file_name, imported_day) VALUES (?, ?, ?, ?)',
  ).run(id, accountId, fileName, importedDay);
}

// Stores a Transaction, one without an Import for the import id null.
export function storeTransaction(
  db: DatabaseSync,
  id: string,
  accountId: string,
  importId: string | null,
  day: string,
  cents: Cents,
  merchant: string,
  purpose: string,
): void {
  db.prepare(
    'INSERT INTO transactions (id, account_id, import_id, day, cents, merchant, purpose) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).run(id, accountId, importId, day, cents, merchant, purpose);
}

// Every row of the bank_profiles table as stored, in creation order.
export function readStoredBankProfiles(
  db: DatabaseSync,
): Record<string, unknown>[] {
  return db
    .prepare(
      'SELECT id, name, columns, mapping FROM bank_profiles ORDER BY rowid',
    )
    .all()
    .map((row) => ({ ...row }));
}

// The last account of every Bank profile as stored, in creation order. Apart
// from readStoredBankProfiles, whose rows are what a Bank profile was first
// saved with and another mapping changes.
export function readStoredLastAccounts(
  db: DatabaseSync,
): Record<string, unknown>[] {
  return db
    .prepare('SELECT id, last_account_id FROM bank_profiles ORDER BY rowid')
    .all()
    .map((row) => ({ ...row }));
}

// Every row of the imports table as stored, in creation order.
export function readStoredImports(db: DatabaseSync): Record<string, unknown>[] {
  return db
    .prepare(
      'SELECT id, account_id, file_name, imported_day FROM imports ORDER BY rowid',
    )
    .all()
    .map((row) => ({ ...row }));
}

// Every row of the transactions table as stored, in creation order.
export function readStoredTransactions(
  db: DatabaseSync,
): Record<string, unknown>[] {
  return db
    .prepare(
      'SELECT id, account_id, import_id, day, cents, merchant, purpose FROM transactions ORDER BY rowid',
    )
    .all()
    .map((row) => ({ ...row }));
}
