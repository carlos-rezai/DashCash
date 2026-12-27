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

// The names of a bank's currency column, compared in any case and without outer
// spaces, and the form of a currency code.
const CURRENCY_COLUMNS = ['währung', 'waehrung'];
const CURRENCY_CODE = /^[a-z]{3}$/i;

// The readable rows in file order, their texts as written, and the places of the
// others, ascending. Every other row is an Unreadable row: none is left out as a
// footer. So is a row whose cells may have moved, so that no wrong amount is
// read: one with a filled cell beyond the Header row's last column, or without a
// currency code in the currency column, which is found by its name.
export function readImportRows(
  rows: readonly (readonly string[])[],
  mapping: ColumnMapping,
  columns: readonly string[],
): { rows: ImportRow[]; unreadablePlaces: number[] } {
  const currencyColumn = columns.findIndex((name) =>
    CURRENCY_COLUMNS.includes(name.trim().toLowerCase()),
  );
  const unreadablePlaces: number[] = [];
  const readableRows = rows.flatMap((row, place): ImportRow[] => {
    // Without a column, and past the end of a short row, a cell is empty.
    const readCell = (column: number | null) =>
      column === null ? '' : (row[column] ?? '');
    const day = parseBankDay(readCell(mapping.date));
    const cents = parseBankAmount(readCell(mapping.amount));
    const isTooLong = row
      .slice(columns.length)
      .some((cell) => cell.trim() !== '');
    const lacksCurrency =
      currencyColumn !== -1 &&
      !CURRENCY_CODE.test(readCell(currencyColumn).trim());

    // An empty day or amount does not parse, but an empty merchant is accepted:
    // only the merchant's column has to be asked for.
    if (
      isTooLong ||
      lacksCurrency ||
      day === null ||
      cents === null ||
      mapping.merchant === null
    ) {
      unreadablePlaces.push(place);
      return [];
    }
    return [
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

  return { rows: readableRows, unreadablePlaces };
}
