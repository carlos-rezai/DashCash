import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../openDatabase/openDatabase.ts';
import { MIGRATIONS } from '../migrations/migrations.ts';
import { listCategories } from '../listCategories/listCategories.ts';
import {
  readCategoryRows,
  storeCategory,
} from '../test-support/categoryRows/categoryRows.ts';
import { updateCategory } from './updateCategory.ts';

// Renaming and recolouring a stored Category (13 design log Q12, Q14, Q16) in
// an in-memory Database with the committed Migrations: a request that fails
// isCategoryUpdate throws and writes nothing; otherwise the name and the
// colour are stored, never the kind. An unknown id changes nothing.

let db: DatabaseSync;

// Every test starts from Cash, which the Migrations store, and three invented
// categories, the updated one in the middle.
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

const COMICS_UPDATE = {
  id: 'cat-invented-b',
  name: 'Invented Comics',
  colour: 34,
};

describe('updateCategory', () => {
  it('stores the name and the colour, and keeps the kind, built_in, the other rows and the order', () => {
    updateCategory(db, COMICS_UPDATE);

    expect(readCategoryRows(db)).toStrictEqual([
      CASH_ROW,
      WAGES_ROW,
      { ...BOOKS_ROW, name: 'Invented Comics', colour: 34 },
      GARDEN_ROW,
    ]);
  });

  it('keeps the kind and built_in also when the request carries others', () => {
    updateCategory(db, {
      ...COMICS_UPDATE,
      kind: 'income',
      built_in: 1,
      builtIn: true,
    });

    expect(readCategoryRows(db)).toStrictEqual([
      CASH_ROW,
      WAGES_ROW,
      { ...BOOKS_ROW, name: 'Invented Comics', colour: 34 },
      GARDEN_ROW,
    ]);
  });

  it('lets listCategories return the new name and colour in the same place', () => {
    updateCategory(db, COMICS_UPDATE);

    expect(
      listCategories(db).map(({ id, name, colour }) => ({ id, name, colour })),
    ).toStrictEqual([
      { id: 'cash', name: 'Cash', colour: 10 },
      { id: 'cat-invented-c', name: 'Invented Wages', colour: 5 },
      COMICS_UPDATE,
      { id: 'cat-invented-a', name: 'Invented Garden', colour: 28 },
    ]);
  });

  it('renames and recolours the Built-in category, which stays built in', () => {
    updateCategory(db, { id: 'cash', name: 'Invented Coins', colour: 33 });

    expect(readCategoryRows(db)).toStrictEqual([
      { ...CASH_ROW, name: 'Invented Coins', colour: 33 },
      WAGES_ROW,
      BOOKS_ROW,
      GARDEN_ROW,
    ]);
  });

  it.each([
    { case: 'a taken name', change: { name: 'Cash' } },
    { case: 'a taken colour', change: { colour: 10 } },
  ])('accepts $case', ({ change }) => {
    updateCategory(db, { ...COMICS_UPDATE, ...change });

    expect(readCategoryRows(db)[2]).toStrictEqual({
      ...BOOKS_ROW,
      ...COMICS_UPDATE,
      ...change,
    });
  });

  it.each([
    { case: 'an unknown id', id: 'cat-invented-unknown' },
    { case: 'an empty id', id: '' },
    { case: 'an id in other case', id: 'CASH' },
  ])('changes nothing and succeeds for $case', ({ id }) => {
    expect(() => {
      updateCategory(db, { ...COMICS_UPDATE, id });
    }).not.toThrow();

    expect(readCategoryRows(db)).toStrictEqual([
      CASH_ROW,
      WAGES_ROW,
      BOOKS_ROW,
      GARDEN_ROW,
    ]);
  });

  it.each([
    { case: 'undefined', request: undefined },
    { case: 'null', request: null },
    { case: 'a string', request: 'cat-invented-b' },
    { case: 'an empty object', request: {} },
    { case: 'an empty name', request: { ...COMICS_UPDATE, name: '' } },
    {
      case: 'an untrimmed name',
      request: { ...COMICS_UPDATE, name: ' Comics ' },
    },
    { case: 'the colour 41', request: { ...COMICS_UPDATE, colour: 41 } },
    {
      case: 'a colour as a string',
      request: { ...COMICS_UPDATE, colour: '34' },
    },
    { case: 'no id', request: { name: 'Invented Comics', colour: 34 } },
    { case: 'a numeric id', request: { ...COMICS_UPDATE, id: 101 } },
  ])('refuses $case: it throws and writes nothing', ({ request }) => {
    expect(() => {
      updateCategory(db, request);
    }).toThrow();

    expect(readCategoryRows(db)).toStrictEqual([
      CASH_ROW,
      WAGES_ROW,
      BOOKS_ROW,
      GARDEN_ROW,
    ]);
  });
});
