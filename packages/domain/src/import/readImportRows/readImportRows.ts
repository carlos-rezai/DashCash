import type { Cents } from '../../money/cents/cents.ts';
import type { ColumnMapping } from '../columnMapping/columnMapping.ts';
import { parseBankAmount } from '../parseBankAmount/parseBankAmount.ts';
import { parseBankDay } from '../parseBankDay/parseBankDay.ts';

export type Transaction = {
  day: string;
  cents: Cents;
  merchant: string;
  purpose: string;
};

export type ImportRow = Transaction & {
  // Its number among the rows given, from 0: a file's rows without its Closing
  // lines and Pending rows, so the same for every mapping and account.
  place: number;
  // The text of the balance cell, for the Stated balance.
  balanceText: string;
};

// The readable rows in file order, their texts as written. Every other row is an
// Unreadable row: none is left out as a footer.
export function readImportRows(
  rows: readonly (readonly string[])[],
  mapping: ColumnMapping,
): { rows: ImportRow[]; unreadableCount: number } {
  const readableRows = rows.flatMap((row, place): ImportRow[] => {
    // Without a column, and past the end of a short row, a cell is empty.
    const readCell = (column: number | null) =>
      column === null ? '' : (row[column] ?? '');
    const day = parseBankDay(readCell(mapping.date));
    const cents = parseBankAmount(readCell(mapping.amount));

    // An empty day or amount does not parse, but an empty merchant is accepted:
    // only the merchant's column has to be asked for.
    return day === null || cents === null || mapping.merchant === null
      ? []
      : [
          {
            day,
            cents,
            merchant: readCell(mapping.merchant),
            purpose: readCell(mapping.purpose),
            place,
            balanceText: readCell(mapping.balance),
          },
        ];
  });

  return {
    rows: readableRows,
    unreadableCount: rows.length - readableRows.length,
  };
}
