import type { DatabaseSync } from 'node:sqlite';
import type { ImportRequest } from '@dashcash/contract';
import {
  canHoldAmount,
  type ColumnMapping,
  guessMapping,
  isColumnMapping,
} from '@dashcash/domain/import/columnMapping/columnMapping';
import { decodeCsv } from '@dashcash/domain/import/decodeCsv/decodeCsv';
import { parseCsv } from '@dashcash/domain/import/parseCsv/parseCsv';
import {
  type ImportRow,
  readImportRows,
} from '@dashcash/domain/import/readImportRows/readImportRows';
import { splitPendingRows } from '@dashcash/domain/import/splitPendingRows/splitPendingRows';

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

// What an Import of the request's file into its account would do. Null when the
// file is no CSV. It reads the Database and writes nothing. The request is
// already checked.
export function planImport(
  db: DatabaseSync,
  request: ImportRequest,
): ImportPlan | null {
  const account = db
    .prepare('SELECT 1 FROM accounts WHERE id = ?')
    .get(request.accountId);
  if (account === undefined) {
    throw new Error('Refused an Import: no such account');
  }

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
  // As ISO texts the days sort by time.
  const days = rows.map(({ day }) => day).sort();
  const [from] = days;
  const to = days.at(-1);

  return {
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
  };
}
