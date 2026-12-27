const WORD_BEFORE = '(?:Letzter|Neuer|Alter|Aktueller)';
const WORD =
  '(?:Kontostand|Saldo|Endsaldo|Schlusssaldo|Abschlusssaldo|Anfangssaldo|Summe|Gesamtsumme)';
const DAY = String.raw`\d{1,2}\.\d{1,2}\.(?:\d{4}|\d{2})|\d{4}-\d{2}-\d{2}`;
const CURRENCY = '(?:€|EUR)';
// German notation, as a bank's amount is read (design log Q13 and A1).
const NUMBER = String.raw`[+\-\u2212]?(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?`;
const AMOUNT = `${CURRENCY}?(?:${NUMBER})${CURRENCY}?`;
const PART = `(?:${DAY}|${AMOUNT}|${CURRENCY}|am|vom|per|zum)`;

// The whole cell: the word, then nothing but parts that each stand after a space
// or a colon.
const CLOSING_CELL = new RegExp(
  String.raw`^(?:${WORD_BEFORE}\s+)?${WORD}(?:[\s:]+${PART})*[\s:]*$`,
  'i',
);

const isClosingLine = (row: string[]) => {
  const firstFilled = row
    .map((cell) => cell.trim())
    .find((cell) => cell !== '');

  return firstFilled !== undefined && CLOSING_CELL.test(firstFilled);
};

// The rows without the Closing lines at their end. A row above a row that is
// none stays.
export function dropClosingLines(rows: readonly string[][]): string[][] {
  return rows.slice(0, rows.findLastIndex((row) => !isClosingLine(row)) + 1);
}
