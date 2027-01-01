import type { DatabaseSync } from 'node:sqlite';
import { type ImportRequest, isIsoDay } from '@dashcash/contract';
import { isAccountType } from '@dashcash/domain/accounts/accountTypes/accountTypes';
import type {
  AnchoredAccount,
  DatedCents,
} from '@dashcash/domain/accounts/balanceToday/balanceToday';
import { computeBalanceOn } from '@dashcash/domain/accounts/computeBalanceOn/computeBalanceOn';
import { chooseNewRows } from '@dashcash/domain/import/chooseNewRows/chooseNewRows';
import {
  canHoldAmount,
  type ColumnMapping,
  guessMapping,
  isColumnMapping,
} from '@dashcash/domain/import/columnMapping/columnMapping';
import { computeImportCorrections } from '@dashcash/domain/import/computeImportCorrections/computeImportCorrections';
import { decodeCsv } from '@dashcash/domain/import/decodeCsv/decodeCsv';
import { findDuplicates } from '@dashcash/domain/import/findDuplicates/findDuplicates';
import { findStatedBalance } from '@dashcash/domain/import/findStatedBalance/findStatedBalance';
import { parseCsv } from '@dashcash/domain/import/parseCsv/parseCsv';
import {
  type ImportRow,
  readImportRows,
} from '@dashcash/domain/import/readImportRows/readImportRows';
import { splitPendingRows } from '@dashcash/domain/import/splitPendingRows/splitPendingRows';
import {
  type MonthTotals,
  sumMonths,
} from '@dashcash/domain/import/sumMonths/sumMonths';
import { sumSpending } from '@dashcash/domain/import/sumSpending/sumSpending';
import {
  type Cents,
  isCents,
  toCents,
} from '@dashcash/domain/money/cents/cents';
import { readTransactions } from '../readTransactions/readTransactions.ts';

export type ImportPlan = {
  columns: string[]; // the Header row
  firstRow: string[]; // the first row below it
  profile: { id: string; name: string; mapping: ColumnMapping } | null;
  mapping: ColumnMapping; // the one used for this plan
  rows: ImportRow[]; // the readable rows, in file order
  rowCount: number; // with the Unreadable and the Pending rows
  unreadableLines: number[]; // the Unreadable rows' lines in the file, ascending
  pendingCount: number;
  period: { from: string; to: string } | null; // of the readable rows
  duplicates: ImportRow[]; // every suspected one, kept or not
  newRows: ImportRow[]; // with the Kept duplicates, in file order
  skippedCount: number; // the Duplicates not kept
  totalSpending: Cents; // of the New rows
  // At the end of the Stated balance's day; null when the file states none.
  balanceCheck: { day: string; stated: Cents; calculated: Cents } | null;
  // The request's month and the one before, in the bank's signs.
  months: { current: MonthTotals; previous: MonthTotals };
};

const isTextList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((entry) => typeof entry === 'string');

// Every stored Bank profile with its Header row. A stored value that fails its
// guard throws: values are checked here, never by SQLite.
function readBankProfiles(db: DatabaseSync) {
  const rows = db
    .prepare('SELECT id, name, columns, mapping FROM bank_profiles')
    .all();
  return rows.map((row) => {
    const { id, name } = row;
    const columns: unknown = JSON.parse(String(row.columns));
    const mapping: unknown = JSON.parse(String(row.mapping));
    if (
      typeof id !== 'string' ||
      typeof name !== 'string' ||
      !isTextList(columns) ||
      !isColumnMapping(mapping)
    ) {
      throw new TypeError('A stored bank profile is malformed');
    }
    return { columns, profile: { id, name, mapping } };
  });
}

// What the account of this id was created with. A missing account throws, and so
// does a stored value that fails its guard.
function readAccount(db: DatabaseSync, accountId: string): AnchoredAccount {
  const row = db
    .prepare('SELECT type, anchor_cents, anchor_day FROM accounts WHERE id = ?')
    .get(accountId);
  if (row === undefined) {
    throw new Error('Refused an Import: no such account');
  }
  const { type, anchor_cents: anchor, anchor_day: anchorDay } = row;
  if (!isAccountType(type) || !isCents(anchor) || !isIsoDay(anchorDay)) {
    throw new TypeError('A stored account is malformed');
  }
  return { type, anchor, anchorDay };
}

// The account's stored Balance corrections. A stored value that fails its guard
// throws.
function readCorrections(db: DatabaseSync, accountId: string): DatedCents[] {
  const rows = db
    .prepare('SELECT day, cents FROM balance_corrections WHERE account_id = ?')
    .all(accountId);
  return rows.map(({ day, cents }) => {
    if (!isIsoDay(day) || !isCents(cents)) {
      throw new TypeError('A stored Balance correction is malformed');
    }
    return { day, cents };
  });
}

// The Import plan, and the Balance corrections its Import adds to keep a
// corrected balance: the plan's Balance check counts them, and the commit stores
// them. Null when the file is no CSV. It reads the Database and writes nothing.
// The request's shape is already checked; a kept place that names no Duplicate
// throws here.
export function planImportWithCorrections(
  db: DatabaseSync,
  request: ImportRequest,
): { plan: ImportPlan; addedCorrections: DatedCents[] } | null {
  // Read before the file, so that a malformed value throws for every file.
  const account = readAccount(db, request.accountId);
  const corrections = readCorrections(db, request.accountId);

  const table = parseCsv(decodeCsv(request.file.content));
  if (table === null) return null;
  // A CSV has at least one row below its Header row.
  const [firstRow = []] = table.rows;

  // A Bank profile is the file's when its Header row is, column by column.
  const header = JSON.stringify(table.columns);
  const profile =
    readBankProfiles(db).find(
      ({ columns }) => JSON.stringify(columns) === header,
    )?.profile ?? null;
  const mapping =
    request.mapping ?? profile?.mapping ?? guessMapping(table.columns);

  // Without an amount, and past the last column, there is no name to refuse.
  const amountColumn =
    mapping.amount === null ? '' : (table.columns[mapping.amount] ?? '');
  if (!canHoldAmount(amountColumn)) {
    throw new Error('Refused an Import: that column cannot hold the amount');
  }

  // Pending rows go before the mapping is applied, so that a row's place is the
  // same for every mapping.
  const booked = splitPendingRows(table);
  const { rows, unreadablePlaces } = readImportRows(
    booked.rows,
    mapping,
    table.columns,
  );
  const unreadable = new Set(unreadablePlaces);
  const transactions = readTransactions(db, request.accountId);
  const duplicates = findDuplicates(rows, transactions);
  const newRows = chooseNewRows(rows, duplicates, request.keptDuplicates);
  if (newRows === null) {
    throw new Error('Refused an Import: a kept row is no duplicate');
  }
  // As ISO texts the days sort by time.
  const days = rows.map(({ day }) => day).sort();
  const [from] = days;
  const to = days.at(-1);

  // What the account would hold after the Import.
  const afterImport = [...transactions, ...newRows];
  const addedCorrections = computeImportCorrections(
    account,
    corrections,
    newRows,
  );

  // The newest row states it, also when that row is a Duplicate.
  const stated = findStatedBalance(rows);
  const balanceCheck = stated && {
    day: stated.day,
    // A Restschuld is positive, whatever sign the bank gives it.
    stated:
      account.type === 'mortgage'
        ? toCents(Math.abs(stated.cents))
        : stated.cents,
    calculated: computeBalanceOn(
      stated.day,
      account,
      [...corrections, ...addedCorrections],
      afterImport,
    ),
  };

  const plan: ImportPlan = {
    columns: table.columns,
    firstRow,
    profile,
    mapping,
    rows,
    rowCount: table.rows.length,
    unreadableLines: booked.lineNumbers.filter((_, place) =>
      unreadable.has(place),
    ),
    pendingCount: booked.pendingCount,
    period: from === undefined || to === undefined ? null : { from, to },
    duplicates,
    newRows,
    // Only Duplicates are left out of the New rows.
    skippedCount: rows.length - newRows.length,
    totalSpending: sumSpending(newRows),
    balanceCheck,
    months: sumMonths(afterImport, request.today),
  };
  return { plan, addedCorrections };
}

// What an Import of the request's file into its account would do, as
// planImportWithCorrections plans it.
export function planImport(
  db: DatabaseSync,
  request: ImportRequest,
): ImportPlan | null {
  return planImportWithCorrections(db, request)?.plan ?? null;
}
