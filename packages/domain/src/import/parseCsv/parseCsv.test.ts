import { describe, expect, it } from 'vitest';
import {
  POSTBANK_HEADER,
  RENAULT_BANK_HEADER,
  SPARKASSE_HEADER,
} from '../../test-support/bankHeaders/bankHeaders.ts';
import { parseCsv } from './parseCsv.ts';

// A bank's text as its Header row and the rows below it, or null when it is no
// CSV (design log Q10, A2, corrections C1, C2, C10 and C18, E1, E2). Only the three
// Header rows are real; every other line is invented. Every expected cell and line
// number is written out by hand.

const toText = (...lines: string[]) => lines.join('\n');

const POSTBANK_TABLE = {
  text: toText(
    POSTBANK_HEADER,
    '02.10.2026;02.10.2026;Kartenzahlung;Nordwind Markt;Einkauf Filiale 12;;;;;;;-86,40;;;;-86,40;;EUR',
    '01.10.2026;01.10.2026;Gutschrift;Seeblick Verlag;Honorar September;;;R-114;;;;1.250,00;;1;;;1.250,00;EUR',
  ),
  table: {
    columns: [
      'Buchungstag',
      'Wert',
      'Umsatzart',
      'Begünstigter / Auftraggeber',
      'Verwendungszweck',
      'IBAN / Kontonummer',
      'BIC',
      'Kundenreferenz',
      'Mandatsreferenz',
      'Gläubiger ID',
      'Fremde Gebühren',
      'Betrag',
      'Abweichender Empfänger',
      'Anzahl der Aufträge',
      'Anzahl der Schecks',
      'Soll',
      'Haben',
      'Währung',
    ],
    rows: [
      [
        ...['02.10.2026', '02.10.2026', 'Kartenzahlung', 'Nordwind Markt'],
        ...['Einkauf Filiale 12', '', '', '', '', '', '', '-86,40'],
        ...['', '', '', '-86,40', '', 'EUR'],
      ],
      [
        ...['01.10.2026', '01.10.2026', 'Gutschrift', 'Seeblick Verlag'],
        ...['Honorar September', '', '', 'R-114', '', '', '', '1.250,00'],
        ...['', '1', '', '', '1.250,00', 'EUR'],
      ],
    ],
    lineNumbers: [2, 3],
  },
};

const POSTBANK_CLOSING_LINE = 'Kontostand;25.10.2026;;;1.234,56;EUR';

const SPARKASSE_TABLE = {
  text: toText(
    SPARKASSE_HEADER,
    '"Haushalt";"02.10.26";"02.10.26";"KARTENZAHLUNG";"Einkauf; Filiale 12";"";"";"";"";"";"";"Nordwind Markt";"";"";"-86,40";"EUR";"Umsatz gebucht"',
    '"Haushalt";"01.10.26";"01.10.26";"GUTSCHRIFT";"Honorar September";"";"";"R-114";"";"";"";"Seeblick Verlag";"";"";"1250,00";"EUR";"Umsatz gebucht"',
  ),
  table: {
    columns: [
      'Auftragskonto',
      'Buchungstag',
      'Valutadatum',
      'Buchungstext',
      'Verwendungszweck',
      'Glaeubiger ID',
      'Mandatsreferenz',
      'Kundenreferenz (End-to-End)',
      'Sammlerreferenz',
      'Lastschrift Ursprungsbetrag',
      'Auslagenersatz Ruecklastschrift',
      'Beguenstigter/Zahlungspflichtiger',
      'Kontonummer/IBAN',
      'BIC (SWIFT-Code)',
      'Betrag',
      'Waehrung',
      'Info',
    ],
    rows: [
      [
        ...['Haushalt', '02.10.26', '02.10.26', 'KARTENZAHLUNG'],
        ...['Einkauf; Filiale 12', '', '', '', '', '', '', 'Nordwind Markt'],
        ...['', '', '-86,40', 'EUR', 'Umsatz gebucht'],
      ],
      [
        ...['Haushalt', '01.10.26', '01.10.26', 'GUTSCHRIFT'],
        ...['Honorar September', '', '', 'R-114', '', '', ''],
        ...['Seeblick Verlag', '', '', '1250,00', 'EUR', 'Umsatz gebucht'],
      ],
    ],
    lineNumbers: [2, 3],
  },
};

const RENAULT_BANK_TABLE = {
  text: toText(
    RENAULT_BANK_HEADER,
    'Tagesgeld;;;Renault Bank;02.10.2026;02.10.2026;Nordwind Markt;;;Gutschrift;Sparrate Oktober;250,00;EUR;1.750,00;;;;',
    'Tagesgeld;;;Renault Bank;01.10.2026;01.10.2026;;;;Zinsen;;1,50;EUR;1.500,00;;;;',
  ),
  table: {
    columns: [
      'Bezeichnung Auftragskonto',
      'IBAN Auftragskonto',
      'BIC Auftragskonto',
      'Bankname Auftragskonto',
      'Buchungstag',
      'Valutadatum',
      'Name Zahlungsbeteiligter',
      'IBAN Zahlungsbeteiligter',
      'BIC (SWIFT-Code) Zahlungsbeteiligter',
      'Buchungstext',
      'Verwendungszweck',
      'Betrag',
      'Waehrung',
      'Saldo nach Buchung',
      'Bemerkung',
      'Gekennzeichneter Umsatz',
      'Glaeubiger ID',
      'Mandatsreferenz',
    ],
    rows: [
      [
        ...['Tagesgeld', '', '', 'Renault Bank', '02.10.2026', '02.10.2026'],
        ...['Nordwind Markt', '', '', 'Gutschrift', 'Sparrate Oktober'],
        ...['250,00', 'EUR', '1.750,00', '', '', '', ''],
      ],
      [
        ...['Tagesgeld', '', '', 'Renault Bank', '01.10.2026', '01.10.2026'],
        ...['', '', '', 'Zinsen', '', '1,50', 'EUR', '1.500,00'],
        ...['', '', '', ''],
      ],
    ],
    lineNumbers: [2, 3],
  },
};

const COLUMNS = ['Datum', 'Empfänger', 'Betrag'];
const HEADER = 'Datum;Empfänger;Betrag';

const DELIMITERS = [
  {
    delimiter: 'semicolon',
    text: 'Datum;Empfänger;Betrag\n02.10.2026;Nordwind;-86.40',
  },
  {
    delimiter: 'tab',
    text: 'Datum\tEmpfänger\tBetrag\n02.10.2026\tNordwind\t-86.40',
  },
  {
    delimiter: 'comma',
    text: 'Datum,Empfänger,Betrag\n02.10.2026,Nordwind,-86.40',
  },
  {
    delimiter: 'comma, every cell quoted',
    text: '"Datum","Empfänger","Betrag"\n"02.10.2026","Nordwind","-86.40"',
  },
];

// The later delimiter would give more filled cells each time.
const TWO_DELIMITERS = [
  {
    case: 'semicolon before tab',
    text: 'A\ta\ta;B\tb;C\n1\t1\t1;2\t2;3',
    table: {
      columns: ['A\ta\ta', 'B\tb', 'C'],
      rows: [['1\t1\t1', '2\t2', '3']],
      lineNumbers: [2],
    },
  },
  {
    case: 'semicolon before comma',
    text: 'A,a,a;B,b;C\n1,1,1;2,2;3',
    table: {
      columns: ['A,a,a', 'B,b', 'C'],
      rows: [['1,1,1', '2,2', '3']],
      lineNumbers: [2],
    },
  },
  {
    case: 'tab before comma',
    text: 'A,a,a\tB,b\tC\n1,1,1\t2,2\t3',
    table: {
      columns: ['A,a,a', 'B,b', 'C'],
      rows: [['1,1,1', '2,2', '3']],
      lineNumbers: [2],
    },
  },
];

const CELLS = [
  { case: 'a delimiter in quotes', cell: '"Nord;wind"', expected: 'Nord;wind' },
  {
    case: 'a doubled quote in quotes',
    cell: '"Markt ""Nordwind"" Kiel"',
    expected: 'Markt "Nordwind" Kiel',
  },
  {
    case: 'a doubled quote at both ends',
    cell: '"""Nordwind"""',
    expected: '"Nordwind"',
  },
  {
    case: 'a doubled quote before a delimiter',
    cell: '"Nord"";wind"',
    expected: 'Nord";wind',
  },
  {
    case: 'a line feed in quotes',
    cell: '"Nord\nwind"',
    expected: 'Nord\nwind',
  },
  {
    case: 'a CRLF in quotes',
    cell: '"Nord\r\nwind"',
    expected: 'Nord\r\nwind',
  },
  { case: 'an empty cell in quotes', cell: '""', expected: '' },
  {
    case: 'quotes inside an unquoted cell',
    cell: 'Markt "Nordwind" Kiel',
    expected: 'Markt "Nordwind" Kiel',
  },
  {
    case: 'one quote inside an unquoted cell',
    cell: 'Rohr 3/4" Nordwind',
    expected: 'Rohr 3/4" Nordwind',
  },
  {
    case: 'a doubled quote inside an unquoted cell',
    cell: 'Markt ""Nordwind',
    expected: 'Markt ""Nordwind',
  },
  {
    case: 'a quote after a space',
    cell: ' "Nordwind"',
    expected: ' "Nordwind"',
  },
  {
    case: 'outer spaces',
    cell: '  Nordwind Markt ',
    expected: '  Nordwind Markt ',
  },
  {
    case: 'outer spaces in quotes',
    cell: '"  Nordwind Markt "',
    expected: '  Nordwind Markt ',
  },
  { case: 'spaces alone', cell: '  ', expected: '  ' },
];

const LINE_ENDS = [
  { case: 'LF, the last line without', end: '\n', last: '' },
  { case: 'LF, the last line with', end: '\n', last: '\n' },
  { case: 'CRLF, the last line without', end: '\r\n', last: '' },
  { case: 'CRLF, the last line with', end: '\r\n', last: '\r\n' },
];

const FIRST_ROW = '02.10.2026;Nordwind;-86,40';
const TWO_LINES_ROW = '02.10.2026;"Nord\nwind";-86,40';
const LAST_ROW = '01.10.2026;Seeblick;-9,90';

// The lines count from 1 at the top of the file, as an editor shows them.
const LINES = [
  {
    case: 'below the Header row on the first line',
    lines: [HEADER, FIRST_ROW, LAST_ROW],
    expected: [2, 3],
  },
  {
    case: 'with lines above the Header row, a blank one among them',
    lines: ['Umsätze', '', 'Girokonto;Haushalt', HEADER, FIRST_ROW, LAST_ROW],
    expected: [5, 6],
  },
  {
    case: 'with blank lines above, below and between the rows',
    lines: ['', HEADER, '', FIRST_ROW, '', ';;', LAST_ROW, ''],
    expected: [4, 7],
  },
  {
    case: 'below a row with a line break in quotes',
    lines: [HEADER, TWO_LINES_ROW, LAST_ROW],
    expected: [2, 4],
  },
  {
    case: 'below a row with line breaks in two cells, two of them in one',
    lines: [HEADER, '"02.10.\n2026";"\nNord\nwind";-86,40', LAST_ROW],
    expected: [2, 6],
  },
  {
    case: 'below line breaks in quotes in the Header row and above it',
    lines: [
      '"Umsätze\nOktober"',
      'Datum;"Empfänger\nName";Betrag',
      FIRST_ROW,
      LAST_ROW,
    ],
    expected: [5, 6],
  },
  {
    case: 'without a number for a Closing line',
    lines: [HEADER, FIRST_ROW, LAST_ROW, '', 'Kontostand;1.234,56'],
    expected: [2, 3],
  },
];

const ROWS_WITHOUT_A_FILLED_CELL = [
  { case: 'a blank line', line: '' },
  { case: 'a line of spaces', line: '   ' },
  { case: 'empty cells, more than the table has', line: ';;;;;' },
  { case: 'cells of spaces', line: ' ;  ; ; ; ' },
  { case: 'empty cells in quotes', line: '"";"";"";""' },
];

const NO_CSV = [
  { case: 'an empty text', text: '' },
  {
    case: 'a prose text with at most one comma in a line',
    text: toText(
      'Liebe Kundin, lieber Kunde',
      'im Oktober ist unsere Filiale geschlossen.',
      'Danach sind wir wieder da, wie immer.',
      'Ihre Bank',
    ),
  },
  {
    case: 'rows of two filled cells',
    text: toText('Datum;Betrag', '02.10.2026;-86,40', '01.10.2026;-9,90'),
  },
  {
    case: 'rows of two filled cells and an empty one',
    text: toText('Datum;;Betrag', '02.10.2026; ;-86,40', '01.10.2026;;-9,90'),
  },
  { case: 'a header alone', text: HEADER },
  { case: 'a header alone with its line break', text: `${HEADER}\n` },
  {
    case: 'a header with only blank lines below it',
    text: toText(HEADER, '', '   ', ';;', ''),
  },
  {
    case: 'a header with lines above it and none below',
    text: toText('Kontoart;Girokonto', 'Zeitraum;Oktober 2026', HEADER),
  },
  {
    case: 'a header with a Closing line alone below it',
    text: toText(POSTBANK_HEADER, POSTBANK_CLOSING_LINE),
  },
];

const NEVER_CLOSED = [
  {
    case: 'in the last row',
    text: toText(HEADER, '02.10.2026;Nordwind;-86,40', '01.10.2026;"Seeblick'),
  },
  {
    case: 'before further rows',
    text: toText(
      HEADER,
      '03.10.2026;Nordwind;-86,40',
      '02.10.2026;"Seeblick;-9,90',
      '01.10.2026;Hafen;-1,50',
    ),
  },
  {
    case: 'after a doubled quote at the end',
    text: toText(
      HEADER,
      '02.10.2026;Nordwind;-86,40',
      '01.10.2026;"Seeblick""',
    ),
  },
  {
    case: 'in a semicolon file whose rows also have three cells between commas',
    text: toText(
      HEADER,
      '02.10.2026;"Obst, Brot, Milch;-86,40',
      '01.10.2026;Obst, Brot, Milch;-9,90',
    ),
  },
  {
    case: 'at a line end, before further quoted rows',
    text: toText(
      '"Datum";"Empfänger";"Betrag"',
      '"03.10.2026";"Nordwind";"-86,40',
      '"02.10.2026";"Seeblick";"-9,90"',
      '"01.10.2026";"Hafen";"-1,50"',
    ),
  },
  {
    case: 'with text behind its closing quote',
    text: toText(HEADER, '02.10.2026;"Nord" Kiel;-86,40'),
  },
];

describe('parseCsv', () => {
  describe('reads the export of', () => {
    it.each([
      { bank: 'Postbank', ...POSTBANK_TABLE },
      { bank: 'Sparkasse', ...SPARKASSE_TABLE },
      { bank: 'Renault Bank', ...RENAULT_BANK_TABLE },
    ])('$bank', ({ text, table }) => {
      expect(parseCsv(text)).toStrictEqual(table);
    });

    it('Postbank below account details, a period and a balance', () => {
      const text = toText(
        'Umsätze',
        'Kontoart;Kontobezeichnung;Währung',
        'Girokonto;Haushalt;EUR',
        'Zeitraum: 01.10.2026 - 25.10.2026',
        'Letzter Kontostand;;;;1.234,56;EUR',
        POSTBANK_TABLE.text,
      );

      expect(parseCsv(text)).toStrictEqual({
        ...POSTBANK_TABLE.table,
        lineNumbers: [7, 8],
      });
    });

    it.each([
      { case: 'a Closing line', end: [POSTBANK_CLOSING_LINE] },
      {
        case: 'a Closing line between blank lines',
        end: ['', ';;;', POSTBANK_CLOSING_LINE, '   ', '', ''],
      },
    ])('Postbank between a preamble and $case', ({ end }) => {
      const text = toText(
        'Umsätze',
        'Girokonto;Haushalt;EUR',
        'Zeitraum: 01.10.2026 - 25.10.2026',
        POSTBANK_TABLE.text,
        ...end,
      );

      expect(parseCsv(text)).toStrictEqual({
        ...POSTBANK_TABLE.table,
        lineNumbers: [5, 6],
      });
    });
  });

  describe('finds the delimiter', () => {
    it.each(DELIMITERS)('$delimiter', ({ text }) => {
      expect(parseCsv(text)).toStrictEqual({
        columns: COLUMNS,
        rows: [['02.10.2026', 'Nordwind', '-86.40']],
        lineNumbers: [2],
      });
    });

    it.each(TWO_DELIMITERS)('$case when both fit', ({ text, table }) => {
      expect(parseCsv(text)).toStrictEqual(table);
    });

    it('keeps amounts with a comma whole in a semicolon file', () => {
      const text = toText(
        HEADER,
        '02.10.2026;Nordwind;-86,40',
        '01.10.2026;Seeblick;1.250,00',
      );

      expect(parseCsv(text)).toStrictEqual({
        columns: COLUMNS,
        rows: [
          ['02.10.2026', 'Nordwind', '-86,40'],
          ['01.10.2026', 'Seeblick', '1.250,00'],
        ],
        lineNumbers: [2, 3],
      });
    });

    it('by filled cells: a cell of spaces alone is none', () => {
      const text = toText('Datum; ;Tag,Empfänger,Betrag', '2; ;5,Nordwind,-9');

      expect(parseCsv(text)).toStrictEqual({
        columns: ['Datum; ;Tag', 'Empfänger', 'Betrag'],
        rows: [['2; ;5', 'Nordwind', '-9']],
        lineNumbers: [2],
      });
    });

    it('comma, though a quote stays open between semicolons', () => {
      const text = toText(
        'Datum,Empfänger,Betrag',
        '02.10.2026,"Nordwind',
        '",-86.40',
      );

      expect(parseCsv(text)).toStrictEqual({
        columns: COLUMNS,
        rows: [['02.10.2026', 'Nordwind\n', '-86.40']],
        lineNumbers: [2],
      });
    });
  });

  describe('reads a cell', () => {
    it.each(CELLS)('with $case', ({ cell, expected }) => {
      const text = toText(HEADER, `02.10.2026;${cell};-86,40`);

      expect(parseCsv(text)).toStrictEqual({
        columns: COLUMNS,
        rows: [['02.10.2026', expected, '-86,40']],
        lineNumbers: [2],
      });
    });

    it('of the header as written', () => {
      const text = toText(
        ' Datum;"Empfänger; ""Name""";Betrag ',
        '02.10.2026;Nordwind;-86,40',
      );

      expect(parseCsv(text)).toStrictEqual({
        columns: [' Datum', 'Empfänger; "Name"', 'Betrag '],
        lineNumbers: [2],
        rows: [['02.10.2026', 'Nordwind', '-86,40']],
      });
    });

    it('that is empty after a trailing delimiter', () => {
      const text = toText(`${HEADER};`, '02.10.2026;Nordwind;-86,40;');

      expect(parseCsv(text)).toStrictEqual({
        columns: ['Datum', 'Empfänger', 'Betrag', ''],
        rows: [['02.10.2026', 'Nordwind', '-86,40', '']],
        lineNumbers: [2],
      });
    });
  });

  describe('reads lines that end in', () => {
    it.each(LINE_ENDS)('$case', ({ end, last }) => {
      const lines = [
        HEADER,
        '02.10.2026;Nordwind;-86,40',
        '01.10.2026;Seeblick;"-9,90"',
      ];

      expect(parseCsv(lines.join(end) + last)).toStrictEqual({
        columns: COLUMNS,
        lineNumbers: [2, 3],
        rows: [
          ['02.10.2026', 'Nordwind', '-86,40'],
          ['01.10.2026', 'Seeblick', '-9,90'],
        ],
      });
    });
  });

  describe('finds the Header row', () => {
    it('as the first of two rows with equally many filled cells', () => {
      const text = toText(HEADER, '02.10.2026;Nordwind;-86,40');

      expect(parseCsv(text)).toStrictEqual({
        columns: COLUMNS,
        lineNumbers: [2],
        rows: [['02.10.2026', 'Nordwind', '-86,40']],
      });
    });

    it('below a row of three filled cells when it has more', () => {
      const text = toText(
        'Girokonto;Haushalt;EUR',
        `${HEADER};Zweck`,
        '02.10.2026;Nordwind;-86,40;Einkauf',
      );

      expect(parseCsv(text)).toStrictEqual({
        columns: [...COLUMNS, 'Zweck'],
        lineNumbers: [3],
        rows: [['02.10.2026', 'Nordwind', '-86,40', 'Einkauf']],
      });
    });

    it('below a longer row with fewer filled cells', () => {
      const text = toText(
        'Kontostand; ;;  ;1.234,56',
        HEADER,
        '02.10.2026;Nordwind;-86,40',
      );

      expect(parseCsv(text)).toStrictEqual({
        columns: COLUMNS,
        lineNumbers: [3],
        rows: [['02.10.2026', 'Nordwind', '-86,40']],
      });
    });
  });

  describe('drops a row without a filled cell', () => {
    it.each(ROWS_WITHOUT_A_FILLED_CELL)(
      '$case, above, between and below',
      ({ line }) => {
        const text = toText(
          line,
          HEADER,
          line,
          '02.10.2026;Nordwind;-86,40',
          line,
          '01.10.2026;Seeblick;-9,90',
          line,
          line,
        );

        expect(parseCsv(text)).toStrictEqual({
          columns: COLUMNS,
          lineNumbers: [4, 6],
          rows: [
            ['02.10.2026', 'Nordwind', '-86,40'],
            ['01.10.2026', 'Seeblick', '-9,90'],
          ],
        });
      },
    );
  });

  it('keeps a row with one filled cell, as short as it is', () => {
    const text = toText(HEADER, '02.10.2026;Nordwind;-86,40', '01.10.2026');

    expect(parseCsv(text)).toStrictEqual({
      columns: COLUMNS,
      rows: [['02.10.2026', 'Nordwind', '-86,40'], ['01.10.2026']],
      lineNumbers: [2, 3],
    });
  });

  describe.each([
    { lineEnd: 'LF', end: '\n' },
    { lineEnd: 'CRLF', end: '\r\n' },
  ])(
    'gives the line of the file each row starts on, with $lineEnd,',
    ({ end }) => {
      it.each(LINES)('$case', ({ lines, expected }) => {
        const text = toText(...lines).replaceAll('\n', end);

        expect(parseCsv(text)?.lineNumbers).toStrictEqual(expected);
      });
    },
  );

  it('counts a line feed in quotes as a line of a file with CRLF', () => {
    const text = [HEADER, TWO_LINES_ROW, LAST_ROW].join('\r\n');

    expect(parseCsv(text)?.lineNumbers).toStrictEqual([2, 4]);
  });

  describe('is null for', () => {
    it.each(NO_CSV)('$case', ({ text }) => {
      expect(parseCsv(text)).toBeNull();
    });
  });

  describe('is null for a quote never closed', () => {
    it.each(NEVER_CLOSED)('$case', ({ text }) => {
      expect(parseCsv(text)).toBeNull();
    });
  });
});
