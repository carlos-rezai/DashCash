import { dropClosingLines } from '../dropClosingLines/dropClosingLines.ts';

export type CsvTable = { columns: string[]; rows: string[][] };

const DELIMITERS = [';', '\t', ','];
const FILLED_CELLS_OF_A_TABLE = 3;

// Every row of the text as this delimiter reads it, and whether every quoted
// cell is closed. A match is one cell: its quoted part, when it starts with a
// quote, the text up to the next delimiter or line end, and that end. A quoted
// cell is closed only by a quote with no such text behind it: else an open quote
// would be closed by the first quote of a later line.
function readRows(text: string, delimiter: string) {
  const cell = new RegExp(
    `(?:"((?:[^"]|"")*)("?))?(.*?)(${delimiter}|\\r?\\n|$)`,
    'gs',
  );
  const rows: string[][] = [];
  let row: string[] = [];
  let isClosed = true;

  for (const [, quoted, closingQuote, rest, end] of text.matchAll(cell)) {
    if (closingQuote === '' || (closingQuote === '"' && rest !== '')) {
      isClosed = false;
    }
    row.push([quoted?.replaceAll('""', '"'), rest].join(''));
    if (end !== delimiter) {
      rows.push(row);
      row = [];
    }
  }

  return { rows, isClosed };
}

const countFilled = (row: string[]) =>
  row.filter((value) => value.trim() !== '').length;

// A bank's text as its Header row, the first of the rows with the most filled
// cells, and the rows below it up to its Closing lines. Null when it is no CSV.
export function parseCsv(text: string): CsvTable | null {
  const reading = DELIMITERS.map((delimiter) => readRows(text, delimiter)).find(
    ({ rows }) =>
      rows.some((row) => countFilled(row) >= FILLED_CELLS_OF_A_TABLE),
  );
  // An open quote would swallow the rows after it.
  if (!reading?.isClosed) return null;

  const filledRows = reading.rows.filter((row) => countFilled(row) > 0);
  const columns = filledRows.reduce((header, row) =>
    countFilled(row) > countFilled(header) ? row : header,
  );
  const belowHeader = filledRows.slice(filledRows.indexOf(columns) + 1);
  // Blank rows are gone by now: one below a Closing line would end the search.
  const rows = dropClosingLines(belowHeader);

  return rows.length > 0 ? { columns, rows } : null;
}
