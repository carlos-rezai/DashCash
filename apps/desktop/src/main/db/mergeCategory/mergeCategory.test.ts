import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../openDatabase/openDatabase.ts';
import { MIGRATIONS } from '../migrations/migrations.ts';
import { listCategories } from '../listCategories/listCategories.ts';
import {
  readCategoryRows,
  storeCategory,
} from '../test-support/categoryRows/categoryRows.ts';
import { updateCategory } from '../updateCategory/updateCategory.ts';
import { mergeCategory } from './mergeCategory.ts';

// The Category merge (13 design log Q16, Q17, A2) in an in-memory Database
// with the committed Migrations: a request that fails isCategoryMerge throws,
// and so does the Built-in category, whatever the replacement; an unknown id
// on either side changes nothing and succeeds; otherwise the category is
// deleted. Whatever deletes nothing is compared over the whole table.

let db: DatabaseSync;

// Every test starts from Cash, which the Migrations store, and three invented
// categories, the merged one in the middle.
beforeEach(() => {
  db = openDatabase(':memory:', MIGRATIONS);
  storeCategory(db, 'cat-invented-c', 'Invented Wages', 5, 'income');
  storeCategory(db, 'cat-invented-b', 'Invented Books', 21, 'fixed');
  storeCategory(db, 'cat-invented-a', 'Invented Garden', 28, 'variable');
});

afterEach(() => {
  db.close();
});

const CASH_ROW = {
  id: 'cash',
  name: 'Cash',
  colour: 10,
  kind: 'variable',
  built_in: 1,
};

const WAGES_ROW = {
  id: 'cat-invented-c',
  name: 'Invented Wages',
  colour: 5,
  kind: 'income',
  built_in: 0,
};

const BOOKS_ROW = {
  id: 'cat-invented-b',
  name: 'Invented Books',
  colour: 21,
  kind: 'fixed',
  built_in: 0,
};

const GARDEN_ROW = {
  id: 'cat-invented-a',
  name: 'Invented Garden',
  colour: 28,
  kind: 'variable',
  built_in: 0,
};

const ALL_ROWS = [CASH_ROW, WAGES_ROW, BOOKS_ROW, GARDEN_ROW];

const BOOKS_INTO_GARDEN = {
  id: 'cat-invented-b',
  replacementId: 'cat-invented-a',
};

describe('mergeCategory', () => {
  it('deletes the category the id names, and keeps the others unchanged and in order', () => {
    expect(readCategoryRows(db)).toStrictEqual(ALL_ROWS);

    mergeCategory(db, BOOKS_INTO_GARDEN);

    expect(readCategoryRows(db)).toStrictEqual([
      CASH_ROW,
      WAGES_ROW,
      GARDEN_ROW,
    ]);
    expect(listCategories(db).map(({ id }) => id)).toStrictEqual([
      'cash',
      'cat-invented-c',
      'cat-invented-a',
    ]);
  });

  it('accepts Cash as the Replacement category, and keeps it unchanged', () => {
    mergeCategory(db, { id: 'cat-invented-b', replacementId: 'cash' });

    expect(readCategoryRows(db)).toStrictEqual([
      CASH_ROW,
      WAGES_ROW,
      GARDEN_ROW,
    ]);
  });

  it.each([
    { case: 'a stored replacement', replacementId: 'cat-invented-a' },
    { case: 'an unknown replacement', replacementId: 'cat-invented-unknown' },
    { case: 'an empty replacement', replacementId: '' },
  ])(
    'refuses the Built-in category with $case: it throws and writes nothing',
    ({ replacementId }) => {
      expect(() => {
        mergeCategory(db, { id: 'cash', replacementId });
      }).toThrow();

      expect(readCategoryRows(db)).toStrictEqual(ALL_ROWS);
    },
  );

  it('refuses the Built-in category also under another name', () => {
    updateCategory(db, { id: 'cash', name: 'Invented Coins', colour: 33 });
    const before = readCategoryRows(db);

    expect(() => {
      mergeCategory(db, { id: 'cash', replacementId: 'cat-invented-a' });
    }).toThrow();

    expect(readCategoryRows(db)).toStrictEqual(before);
  });

  it.each([
    {
      case: 'an unknown id',
      request: { ...BOOKS_INTO_GARDEN, id: 'cat-invented-unknown' },
    },
    { case: 'an empty id', request: { ...BOOKS_INTO_GARDEN, id: '' } },
    {
      case: "Cash's id in other case",
      request: { ...BOOKS_INTO_GARDEN, id: 'CASH' },
    },
    {
      case: 'an unknown replacement',
      request: { ...BOOKS_INTO_GARDEN, replacementId: 'cat-invented-unknown' },
    },
    {
      case: 'an empty replacement',
      request: { ...BOOKS_INTO_GARDEN, replacementId: '' },
    },
    {
      case: 'a replacement in other case',
      request: { ...BOOKS_INTO_GARDEN, replacementId: 'CASH' },
    },
    {
      case: 'two unknown ids',
      request: {
        id: 'cat-invented-unknown',
        replacementId: 'cat-invented-missing',
      },
    },
  ])('changes nothing and succeeds for $case', ({ request }) => {
    expect(() => {
      mergeCategory(db, request);
    }).not.toThrow();

    expect(readCategoryRows(db)).toStrictEqual(ALL_ROWS);
  });

  it.each([
    { case: 'undefined', request: undefined },
    { case: 'null', request: null },
    { case: 'the id as a string', request: 'cat-invented-b' },
    { case: 'an empty object', request: {} },
    {
      case: 'the category as its own replacement',
      request: { id: 'cat-invented-b', replacementId: 'cat-invented-b' },
    },
    { case: 'no replacement', request: { id: 'cat-invented-b' } },
    { case: 'no id', request: { replacementId: 'cat-invented-a' } },
    {
      case: 'a null replacement',
      request: { ...BOOKS_INTO_GARDEN, replacementId: null },
    },
    {
      case: 'an id in an array',
      request: { ...BOOKS_INTO_GARDEN, id: ['cat-invented-b'] },
    },
    {
      case: 'a key beside the two ids',
      request: { ...BOOKS_INTO_GARDEN, name: 'Invented Books' },
    },
    { case: 'an array holding a merge', request: [BOOKS_INTO_GARDEN] },
  ])('refuses $case: it throws and writes nothing', ({ request }) => {
    expect(() => {
      mergeCategory(db, request);
    }).toThrow();

    expect(readCategoryRows(db)).toStrictEqual(ALL_ROWS);
  });

  it('still merges after a refusal and after an unknown id', () => {
    expect(() => {
      mergeCategory(db, { id: 'cash', replacementId: 'cat-invented-a' });
    }).toThrow();
    mergeCategory(db, { ...BOOKS_INTO_GARDEN, id: 'cat-invented-unknown' });

    mergeCategory(db, BOOKS_INTO_GARDEN);

    expect(readCategoryRows(db)).toStrictEqual([
      CASH_ROW,
      WAGES_ROW,
      GARDEN_ROW,
    ]);
  });
});
