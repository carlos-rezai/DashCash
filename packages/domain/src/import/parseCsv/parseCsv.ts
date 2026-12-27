import { dropClosingLines } from '../dropClosingLines/dropClosingLines.ts';

export type CsvTable = {
  columns: string[];
  rows: string[][];
  // The line of the text each row starts on, from 1 at the top.
  lineNumbers: number[];
};

const DELIMITERS = [';', '\t', ','];
const FILLED_CELLS_OF_A_TABLE = 3;

// Every row of the text as this delimiter reads it, with the line it starts on,
// and whether every quoted cell is closed. A match is one cell: its quoted part,
// when it starts with a quote, the text up to the next delimiter or line end,
// and that end. A quoted cell is closed only by a quote with no such text behind
// it: else an open quote would be closed by the first quote of a later line.
function readRows(text: string, delimiter: string) {
  const cell = new RegExp(
    `(?:"((?:[^"]|"")*)("?))?(.*?)(${delimiter}|\\r?\\n|$)`,
    'gs',
  );
  const rows: { cells: string[]; line: number }[] = [];
  let cells: string[] = [];
  let startLine = 1;
  let line = 1;
  let isClosed = true;

  for (const [match, quoted, closingQuote, rest, end] of text.matchAll(cell)) {
    if (closingQuote === '' || (closingQuote === '"' && rest !== '')) {
      isClosed = false;
    }
    cells.push([quoted?.replaceAll('""', '"'), rest].join(''));
    // Line breaks inside quotes count too, as an editor shows them.
    line += match.split('\n').length - 1;
    if (end !== delimiter) {
      rows.push({ cells, line: startLine });
      cells = [];
      startLine = line;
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
      rows.some(({ cells }) => countFilled(cells) >= FILLED_CELLS_OF_A_TABLE),
  );
  // An open quote would swallow the rows after it.
  if (!reading?.isClosed) return null;

  const filledRows = reading.rows.filter(({ cells }) => countFilled(cells) > 0);
  const header = filledRows.reduce((found, row) =>
    countFilled(row.cells) > countFilled(found.cells) ? row : found,
  );
  const belowHeader = filledRows.slice(filledRows.indexOf(header) + 1);
  // Blank rows are gone by now: one below a Closing line would end the search.
  const rows = dropClosingLines(belowHeader.map(({ cells }) => cells));
  // Closing lines are dropped at the end only, so the kept rows are the first.
  const lineNumbers = belowHeader.slice(0, rows.length).map(({ line }) => line);

  return rows.length > 0 ? { columns: header.cells, rows, lineNumbers } : null;
}
