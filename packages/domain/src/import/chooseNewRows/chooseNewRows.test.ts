import { describe, expect, it } from 'vitest';
import { toCents } from '../../money/cents/cents.ts';
import type { ImportRow } from '../readImportRows/readImportRows.ts';
import { chooseNewRows } from './chooseNewRows.ts';

// New rows (design log C6, E7): every row that is no Duplicate, and every
// Duplicate the user keeps, each known by its place alone.

function createRow(parts: Partial<ImportRow> = {}): ImportRow {
  return {
    day: '2026-10-25',
    cents: toCents(-4_218),
    merchant: 'Nordwind Markt GmbH',
    purpose: 'Bestellung Kiel 2281',
    place: 0,
    balanceText: '1.204,50',
    ...parts,
  };
}

// Places with gaps, as Unreadable rows leave them: here no place but the first
// is the row's index too, neither in the file nor among the Duplicates.
const verlag = createRow({ merchant: 'Seeblick Verlag', place: 0 });
const versand = createRow({ merchant: 'Möwe Versand', place: 2 });
const markt = createRow({ place: 3 });
const imbiss = createRow({ merchant: 'Imbiss Deichblick', place: 5 });
const FILE = [verlag, versand, markt, imbiss];
const DUPLICATES = [verlag, markt];

// Two rows of the same content, told apart by nothing but their places.
const first = createRow({ place: 4 });
const second = createRow({ place: 6 });

const REFUSED: readonly {
  what: string;
  rows: readonly ImportRow[];
  duplicates: readonly ImportRow[];
  kept: readonly number[];
}[] = [
  {
    what: 'a row that is no duplicate',
    rows: FILE,
    duplicates: DUPLICATES,
    kept: [2],
  },
  {
    what: 'a row that is no duplicate but equal to one',
    rows: [first, second],
    duplicates: [first],
    kept: [6],
  },
  {
    what: 'a row of a file without duplicates',
    rows: FILE,
    duplicates: [],
    kept: [0],
  },
  {
    what: 'no row, in a gap between two rows',
    rows: FILE,
    duplicates: DUPLICATES,
    kept: [1],
  },
  {
    what: 'no row, after the last one',
    rows: FILE,
    duplicates: DUPLICATES,
    kept: [6],
  },
  {
    what: 'no row, as there are none',
    rows: [],
    duplicates: [],
    kept: [0],
  },
  {
    what: 'no duplicate, after a place that does',
    rows: FILE,
    duplicates: DUPLICATES,
    kept: [3, 2],
  },
  {
    what: 'no duplicate, before a place that does',
    rows: FILE,
    duplicates: DUPLICATES,
    kept: [1, 3],
  },
];

describe('chooseNewRows', () => {
  it('skips every duplicate when none is kept', () => {
    expect(chooseNewRows(FILE, DUPLICATES, [])).toEqual([versand, imbiss]);
  });

  it('brings the first of two duplicates when only that one is kept', () => {
    expect(chooseNewRows(FILE, DUPLICATES, [0])).toEqual([
      verlag,
      versand,
      imbiss,
    ]);
  });

  it.each([{ kept: [0, 3] }, { kept: [3, 0] }])(
    "brings every row in the file's order when all are kept as $kept",
    ({ kept }) => {
      expect(chooseNewRows(FILE, DUPLICATES, kept)).toEqual(FILE);
    },
  );

  it('leaves a kept duplicate between new rows, and every row as it is', () => {
    const rows = [
      createRow({ purpose: ' Abo   Herbst ', place: 1 }),
      createRow({ merchant: 'SEEBLICK Verlag 12 AG', place: 4 }),
      createRow({ cents: toCents(1_950), place: 7, balanceText: '1.162,32 ' }),
    ];

    expect(chooseNewRows(rows, rows.slice(1, 2), [4])).toEqual([
      {
        day: '2026-10-25',
        cents: -4_218,
        merchant: 'Nordwind Markt GmbH',
        purpose: ' Abo   Herbst ',
        place: 1,
        balanceText: '1.204,50',
      },
      {
        day: '2026-10-25',
        cents: -4_218,
        merchant: 'SEEBLICK Verlag 12 AG',
        purpose: 'Bestellung Kiel 2281',
        place: 4,
        balanceText: '1.204,50',
      },
      {
        day: '2026-10-25',
        cents: 1_950,
        merchant: 'Nordwind Markt GmbH',
        purpose: 'Bestellung Kiel 2281',
        place: 7,
        balanceText: '1.162,32 ',
      },
    ]);
  });

  it.each([
    { which: 'first', kept: [4], expected: [first] },
    { which: 'second', kept: [6], expected: [second] },
  ])(
    'brings only the $which of two equal duplicates when only it is kept',
    ({ kept, expected }) => {
      expect(chooseNewRows([first, second], [first, second], kept)).toEqual(
        expected,
      );
    },
  );

  it('brings a new row equal to a skipped duplicate', () => {
    expect(chooseNewRows([first, second], [first], [])).toEqual([second]);
  });

  it('knows a duplicate by its place when it is a copy of the row', () => {
    expect(chooseNewRows([first, second], [{ ...first }], [])).toEqual([
      second,
    ]);
  });

  it('brings every row when there is no duplicate', () => {
    expect(chooseNewRows(FILE, [], [])).toEqual(FILE);
  });

  it('brings nothing without rows', () => {
    expect(chooseNewRows([], [], [])).toEqual([]);
  });

  it.each(REFUSED)(
    'answers null when a kept place names $what',
    ({ rows, duplicates, kept }) => {
      expect(chooseNewRows(rows, duplicates, kept)).toBeNull();
    },
  );
});
