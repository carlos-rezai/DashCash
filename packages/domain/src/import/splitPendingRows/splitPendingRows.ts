import type { CsvTable } from '../parseCsv/parseCsv.ts';

// The column and the cell by which a bank marks a row as not booked yet.
const PENDING_COLUMN = 'info';
const PENDING_MARK = 'umsatz vorgemerkt';

// Both are compared in any case and without outer spaces.
const toComparable = (text: string) => text.trim().toLowerCase();

// The rows without the Pending rows, and how many those are. It takes no Column
// mapping, so no mapping can bring such a row back.
export function splitPendingRows(table: CsvTable): {
  rows: string[][];
  pendingCount: number;
} {
  const place = table.columns.map(toComparable).indexOf(PENDING_COLUMN);
  const rows = table.rows.filter(
    (row) => row.map(toComparable)[place] !== PENDING_MARK,
  );

  return { rows, pendingCount: table.rows.length - rows.length };
}
