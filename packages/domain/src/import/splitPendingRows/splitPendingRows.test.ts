import { describe, expect, it } from 'vitest';
import {
  POSTBANK_HEADER,
  SPARKASSE_HEADER,
} from '../../test-support/bankHeaders/bankHeaders.ts';
import { splitPendingRows } from './splitPendingRows.ts';

// The rows of a CSV without its Pending rows (design log C3 and E5). The Header
// rows are the banks' own; every row is invented.

const POSTBANK = POSTBANK_HEADER.split(';');
const SPARKASSE = SPARKASSE_HEADER.replaceAll('"', '').split(';');

const MARK = 'Umsatz vorgemerkt';

const sparkasseRow = (cells: Record<string, string>) => {
  const filled: Record<string, string> = {
    Buchungstag: '02.10.26',
    Verwendungszweck: 'Einkauf',
    'Beguenstigter/Zahlungspflichtiger': 'Nordwind Markt',
    Betrag: '-86,40',
    Waehrung: 'EUR',
    Info: 'Umsatz gebucht',
    ...cells,
  };

  return SPARKASSE.map((column) => filled[column] ?? '');
};

const BOOKED = sparkasseRow({});
const LATER_BOOKED = sparkasseRow({
  Buchungstag: '01.10.26',
  'Beguenstigter/Zahlungspflichtiger': 'Seeblick Verlag',
  Betrag: '-9,90',
});
const PENDING = sparkasseRow({ Info: MARK });

const PLACES = [
  { place: 'first', rows: [PENDING, BOOKED, LATER_BOOKED] },
  { place: 'between two others', rows: [BOOKED, PENDING, LATER_BOOKED] },
  { place: 'last', rows: [BOOKED, LATER_BOOKED, PENDING] },
];

type RowCase = { case: string; cells: Record<string, string> };

const PENDING_ROWS: RowCase[] = [
  { case: 'marked in capitals', cells: { Info: 'UMSATZ VORGEMERKT' } },
  { case: 'marked in small letters', cells: { Info: 'umsatz vorgemerkt' } },
  { case: 'marked with outer spaces', cells: { Info: `  ${MARK} ` } },
  { case: 'with a broken day', cells: { Info: MARK, Buchungstag: '31.1' } },
  {
    case: 'with neither a day nor an amount',
    cells: { Info: MARK, Buchungstag: '', Betrag: '' },
  },
];

const KEPT_ROWS: RowCase[] = [
  { case: 'marked "Umsatz gebucht"', cells: { Info: 'Umsatz gebucht' } },
  { case: 'with an empty Info', cells: { Info: '' } },
  {
    case: 'whose Info goes on after the mark',
    cells: { Info: `${MARK} und gebucht` },
  },
  {
    case: 'whose Info only ends in the mark',
    cells: { Info: `Kein ${MARK}` },
  },
  { case: 'whose Info is a part of the mark', cells: { Info: 'vorgemerkt' } },
  { case: 'with the mark as its purpose', cells: { Verwendungszweck: MARK } },
];

describe('splitPendingRows', () => {
  it.each(PLACES)('takes out and counts a Pending row $place', ({ rows }) => {
    expect(splitPendingRows({ columns: SPARKASSE, rows })).toStrictEqual({
      rows: [BOOKED, LATER_BOOKED],
      pendingCount: 1,
    });
  });

  it('counts every Pending row and keeps the others in file order', () => {
    const rows = [PENDING, LATER_BOOKED, PENDING, PENDING, BOOKED, PENDING];

    expect(splitPendingRows({ columns: SPARKASSE, rows })).toStrictEqual({
      rows: [LATER_BOOKED, BOOKED],
      pendingCount: 4,
    });
  });

  it('gives no row when every row is a Pending row', () => {
    const rows = [PENDING, PENDING];

    expect(splitPendingRows({ columns: SPARKASSE, rows })).toStrictEqual({
      rows: [],
      pendingCount: 2,
    });
  });

  describe('takes out a row', () => {
    it.each(PENDING_ROWS)('$case', ({ cells }) => {
      const rows = [sparkasseRow(cells), BOOKED];

      expect(splitPendingRows({ columns: SPARKASSE, rows })).toStrictEqual({
        rows: [BOOKED],
        pendingCount: 1,
      });
    });
  });

  describe('keeps a row', () => {
    it.each(KEPT_ROWS)('$case', ({ cells }) => {
      const row = sparkasseRow(cells);

      expect(
        splitPendingRows({ columns: SPARKASSE, rows: [PENDING, row] }),
      ).toStrictEqual({ rows: [row], pendingCount: 1 });
    });

    it('too short to have the column', () => {
      const row = BOOKED.slice(0, SPARKASSE.indexOf('Info'));

      expect(
        splitPendingRows({ columns: SPARKASSE, rows: [PENDING, row] }),
      ).toStrictEqual({ rows: [row], pendingCount: 1 });
    });

    it('with its cells unchanged', () => {
      const row = sparkasseRow({
        Verwendungszweck: '  EINKAUF  im Oktober ',
        Info: ' UMSATZ gebucht ',
      });
      const copy = [...row];

      expect(
        splitPendingRows({ columns: SPARKASSE, rows: [PENDING, row] }),
      ).toStrictEqual({ rows: [copy], pendingCount: 1 });
    });
  });

  it.each(['INFO', 'info', '  Info '])(
    'finds the column by the name "%s", wherever it stands',
    (name) => {
      const table = {
        columns: ['Buchungstag', name, 'Betrag'],
        rows: [
          ['02.10.26', MARK, '-86,40'],
          ['01.10.26', 'Umsatz gebucht', '-9,90'],
        ],
      };

      expect(splitPendingRows(table)).toStrictEqual({
        rows: [['01.10.26', 'Umsatz gebucht', '-9,90']],
        pendingCount: 1,
      });
    },
  );

  describe('keeps every row without a column "Info"', () => {
    it("as in Postbank's table", () => {
      const rows = [
        POSTBANK.map((column) => (column === 'Verwendungszweck' ? MARK : '')),
        POSTBANK.map((column) => (column === 'Betrag' ? '-9,90' : '')),
      ];

      expect(splitPendingRows({ columns: POSTBANK, rows })).toStrictEqual({
        rows,
        pendingCount: 0,
      });
    });

    it.each(['Infotext', 'Zusatzinfo'])('but one named "%s"', (name) => {
      const rows = [['02.10.26', '-86,40', MARK]];

      expect(
        splitPendingRows({ columns: ['Buchungstag', 'Betrag', name], rows }),
      ).toStrictEqual({ rows, pendingCount: 0 });
    });
  });
});
