// Which column of a CSV holds which field, by its place from 0, null for none.
export type ColumnMapping = {
  date: number | null;
  amount: number | null;
  merchant: number | null;
  purpose: number | null;
  balance: number | null;
};

// The names a bank gives the column of each field, the preferred one first.
const COLUMN_NAMES: Readonly<Record<keyof ColumnMapping, readonly string[]>> = {
  date: ['Buchungstag', 'Buchungsdatum', 'Belegdatum', 'Datum'],
  amount: ['Betrag', 'Betrag (€)'],
  merchant: [
    'Beguenstigter/Zahlungspflichtiger',
    'Begünstigter / Auftraggeber',
    'Name Zahlungsbeteiligter',
    'Empfänger',
    'Beschreibung',
    'Text',
  ],
  purpose: ['Verwendungszweck'],
  balance: ['Saldo', 'Saldo nach Buchung'],
};

// Debit and credit, each in a column of its own: neither holds a signed amount.
const NEVER_THE_AMOUNT = ['Soll', 'Haben'];

// Column names are compared in any case and without outer spaces.
const toComparable = (name: string) => name.trim().toLowerCase();

const isPlace = (value: unknown) =>
  value === null || (Number.isInteger(value) && Number(value) >= 0);

export function isColumnMapping(value: unknown): value is ColumnMapping {
  // A non-object has none of the fields; null and undefined become an empty one.
  const mapping = Object(value) as Record<string, unknown>;

  return Object.keys(COLUMN_NAMES).every((field) => isPlace(mapping[field]));
}

export function guessMapping(columns: readonly string[]): ColumnMapping {
  const names = columns.map(toComparable);
  const findPlace = (field: keyof ColumnMapping) =>
    COLUMN_NAMES[field]
      .map((name) => names.indexOf(toComparable(name)))
      .find((place) => place >= 0) ?? null;

  return {
    date: findPlace('date'),
    amount: findPlace('amount'),
    merchant: findPlace('merchant'),
    purpose: findPlace('purpose'),
    balance: findPlace('balance'),
  };
}

export function canHoldAmount(column: string): boolean {
  return !NEVER_THE_AMOUNT.map(toComparable).includes(toComparable(column));
}
