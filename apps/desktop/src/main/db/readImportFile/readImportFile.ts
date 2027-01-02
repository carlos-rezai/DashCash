import type { DatabaseSync } from 'node:sqlite';
import {
  type ColumnMapping,
  isColumnMapping,
} from '@dashcash/domain/import/columnMapping/columnMapping';
import { decodeCsv } from '@dashcash/domain/import/decodeCsv/decodeCsv';
import {
  type CsvTable,
  parseCsv,
} from '@dashcash/domain/import/parseCsv/parseCsv';

export type BankProfile = {
  id: string;
  name: string;
  mapping: ColumnMapping;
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

// The file's table and the Bank profile of its bank, null for a New bank
// format. Null when the file is no CSV. It reads the Database and writes
// nothing.
export function readImportFile(
  db: DatabaseSync,
  content: Uint8Array,
): { table: CsvTable; profile: BankProfile | null } | null {
  const table = parseCsv(decodeCsv(content));
  if (table === null) return null;

  // A Bank profile is the file's when its Header row is, column by column.
  const header = JSON.stringify(table.columns);
  const profile =
    readBankProfiles(db).find(
      ({ columns }) => JSON.stringify(columns) === header,
    )?.profile ?? null;
  return { table, profile };
}
