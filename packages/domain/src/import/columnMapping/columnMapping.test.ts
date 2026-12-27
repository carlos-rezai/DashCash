import { describe, expect, it } from 'vitest';
import {
  POSTBANK_HEADER,
  RENAULT_BANK_HEADER,
  SPARKASSE_HEADER,
} from '../../test-support/bankHeaders/bankHeaders.ts';
import { parseCsv } from '../parseCsv/parseCsv.ts';
import {
  canHoldAmount,
  type ColumnMapping,
  guessMapping,
  isColumnMapping,
} from './columnMapping.ts';

// Column mapping (design log Q11, Q12, C4, C5, E3, E4): which column of a CSV
// holds which field, by its place from 0, and the guess for a New bank format.

const NO_COLUMN: ColumnMapping = {
  date: null,
  amount: null,
  merchant: null,
  purpose: null,
  balance: null,
};

const FIELDS = ['date', 'amount', 'merchant', 'purpose', 'balance'] as const;

// The columns parseCsv reads from a Header row; the row below it is invented.
const readColumns = (header: string) =>
  parseCsv(`${header}\n02.10.2026;Beispielladen;-1,00`)?.columns ?? [];

describe('guessMapping', () => {
  it.each([
    {
      bank: 'Postbank',
      header: POSTBANK_HEADER,
      mapping: { date: 0, amount: 11, merchant: 3, purpose: 4, balance: null },
    },
    {
      bank: 'Sparkasse',
      header: SPARKASSE_HEADER,
      mapping: { date: 1, amount: 14, merchant: 11, purpose: 4, balance: null },
    },
    {
      bank: 'Renault Bank',
      header: RENAULT_BANK_HEADER,
      mapping: { date: 4, amount: 11, merchant: 6, purpose: 10, balance: 13 },
    },
  ])('fits the real export of $bank', ({ header, mapping }) => {
    expect(guessMapping(readColumns(header))).toStrictEqual(mapping);
  });

  // The columns are verbatim from store.js `profiles`.
  it.each([
    {
      profile: 'Sparkasse CSV-CAMT V2',
      columns:
        'Buchungstag · Betrag · Beguenstigter/Zahlungspflichtiger · Verwendungszweck · Saldo',
      mapping: { date: 0, amount: 1, merchant: 2, purpose: 3, balance: 4 },
    },
    {
      profile: 'Postbank Umsatzliste',
      columns: 'Buchungsdatum · Betrag (€) · Empfänger · Verwendungszweck',
      mapping: { date: 0, amount: 1, merchant: 2, purpose: 3, balance: null },
    },
    {
      profile: 'Visa Abrechnung',
      columns: 'Belegdatum · Beschreibung · Betrag',
      mapping: {
        date: 0,
        amount: 2,
        merchant: 1,
        purpose: null,
        balance: null,
      },
    },
    {
      profile: 'Renault Bank direkt',
      columns: 'Datum · Text · Betrag · Saldo',
      mapping: { date: 0, amount: 2, merchant: 1, purpose: null, balance: 3 },
    },
  ])('fits the prototype profile $profile', ({ columns, mapping }) => {
    expect(guessMapping(columns.split(' · '))).toStrictEqual(mapping);
  });

  it('finds no amount in a header with Soll and Haben and no Betrag', () => {
    expect(
      guessMapping(['Buchungstag', 'Text', 'Soll', 'Haben', 'Saldo']),
    ).toStrictEqual({
      date: 0,
      amount: null,
      merchant: 1,
      purpose: null,
      balance: 4,
    });
  });

  it.each([
    'Wert',
    'Valutadatum',
    'Buchungstext',
    'Abweichender Empfänger',
    'Soll',
    'Haben',
    'Lastschrift Ursprungsbetrag',
  ])('never takes the column %s, even with no better one', (column) => {
    expect(guessMapping([column])).toStrictEqual(NO_COLUMN);
  });

  it('finds the names in another case', () => {
    expect(
      guessMapping([
        'BUCHUNGSTAG',
        'betrag',
        'EMPFÄNGER',
        'VerwendungsZweck',
        'saldo nach buchung',
      ]),
    ).toStrictEqual({
      date: 0,
      amount: 1,
      merchant: 2,
      purpose: 3,
      balance: 4,
    });
  });

  it('finds the names with spaces around them', () => {
    expect(
      guessMapping([
        ' Buchungstag',
        'Betrag ',
        ' Empfänger ',
        '  Verwendungszweck',
        'Saldo  ',
      ]),
    ).toStrictEqual({
      date: 0,
      amount: 1,
      merchant: 2,
      purpose: 3,
      balance: 4,
    });
  });

  describe.each([
    { field: 'date', earlier: 'Buchungstag', later: 'Buchungsdatum' },
    { field: 'date', earlier: 'Buchungsdatum', later: 'Belegdatum' },
    { field: 'date', earlier: 'Belegdatum', later: 'Datum' },
    { field: 'amount', earlier: 'Betrag', later: 'Betrag (€)' },
    {
      field: 'merchant',
      earlier: 'Beguenstigter/Zahlungspflichtiger',
      later: 'Begünstigter / Auftraggeber',
    },
    {
      field: 'merchant',
      earlier: 'Begünstigter / Auftraggeber',
      later: 'Name Zahlungsbeteiligter',
    },
    {
      field: 'merchant',
      earlier: 'Name Zahlungsbeteiligter',
      later: 'Empfänger',
    },
    { field: 'merchant', earlier: 'Empfänger', later: 'Beschreibung' },
    { field: 'merchant', earlier: 'Beschreibung', later: 'Text' },
    { field: 'balance', earlier: 'Saldo', later: 'Saldo nach Buchung' },
  ])(
    'takes $earlier rather than $later as the $field',
    ({ field, earlier, later }) => {
      it('when it stands first', () => {
        expect(guessMapping([earlier, later])).toStrictEqual({
          ...NO_COLUMN,
          [field]: 0,
        });
      });

      it('when it stands second', () => {
        expect(guessMapping([later, earlier])).toStrictEqual({
          ...NO_COLUMN,
          [field]: 1,
        });
      });
    },
  );

  it('takes the first of two equal columns', () => {
    const columns = [
      'Buchungstag',
      'Betrag',
      'Empfänger',
      'Verwendungszweck',
      'Saldo',
    ];

    expect(guessMapping([...columns, ...columns])).toStrictEqual({
      date: 0,
      amount: 1,
      merchant: 2,
      purpose: 3,
      balance: 4,
    });
  });

  it('finds nothing in an unknown header, also when a name starts like a known one', () => {
    expect(
      guessMapping([
        'Kontonummer',
        'Datumsformat',
        'Betragsart',
        'Textschlüssel',
        'Verwendungszweck 2',
        'Saldoart',
      ]),
    ).toStrictEqual(NO_COLUMN);
  });

  it('finds nothing without columns', () => {
    expect(guessMapping([])).toStrictEqual(NO_COLUMN);
  });
});

describe('canHoldAmount', () => {
  it.each(['Soll', 'Haben', 'SOLL', 'haben', ' Soll ', ' Haben '])(
    'refuses "%s"',
    (column) => {
      expect(canHoldAmount(column)).toBe(false);
    },
  );

  it.each(['Betrag', 'Sollzins'])('allows "%s"', (column) => {
    expect(canHoldAmount(column)).toBe(true);
  });
});

describe('isColumnMapping', () => {
  const VALID: ColumnMapping = {
    date: 4,
    amount: 11,
    merchant: 6,
    purpose: 10,
    balance: 13,
  };

  it.each([
    { case: 'a place in every field', value: VALID },
    { case: 'place 0', value: { ...VALID, date: 0 } },
    { case: 'no column in any field', value: NO_COLUMN },
  ])('accepts $case', ({ value }) => {
    expect(isColumnMapping(value)).toBe(true);
  });

  describe.each(FIELDS)('for the field %s', (field) => {
    it('rejects a mapping without it', () => {
      const others = Object.entries(VALID).filter(([name]) => name !== field);

      expect(isColumnMapping(Object.fromEntries(others))).toBe(false);
    });

    it.each([
      { case: 'a negative number', place: -1 },
      { case: 'a fraction', place: 1.5 },
      { case: 'a text', place: '1' },
      { case: 'undefined', place: undefined },
    ])('rejects $case', ({ place }) => {
      expect(isColumnMapping({ ...VALID, [field]: place })).toBe(false);
    });
  });

  it.each([
    { case: 'undefined', value: undefined },
    { case: 'null', value: null },
    { case: 'a number', value: 0 },
    { case: 'a text', value: 'Betrag' },
    { case: 'an array of five places', value: [0, 1, 2, 3, 4] },
  ])('rejects $case', ({ value }) => {
    expect(isColumnMapping(value)).toBe(false);
  });
});
