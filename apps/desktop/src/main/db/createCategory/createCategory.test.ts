import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../openDatabase/openDatabase.ts';
import { MIGRATIONS } from '../migrations/migrations.ts';
import { listCategories } from '../listCategories/listCategories.ts';
import {
  readCategoryRows,
  storeCategory,
} from '../test-support/categoryRows/categoryRows.ts';
import { createCategory } from './createCategory.ts';

// Storing a new Category (13 design log Q9, Q10, Q14) in an in-memory Database
// with the committed Migrations: a request that fails isCategoryDraft throws
// and writes nothing; otherwise the category is stored last, with a new id and
// not built in. Main accepts a taken name and a taken colour.

let db: DatabaseSync;

beforeEach(() => {
  db = openDatabase(':memory:', MIGRATIONS);
});

afterEach(() => {
  db.close();
});

// The shape crypto.randomUUID() gives: a version 4 UUID in lower case.
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const BOOKS_DRAFT = { name: 'Invented Books', colour: 21, kind: 'fixed' };

// The Built-in category as stored, which every Database starts with.
const CASH_ROW = {
  id: 'cash',
  name: 'Cash',
  colour: 10,
  kind: 'variable',
  built_in: 1,
};

describe('createCategory', () => {
  it('stores the name, the colour and the kind under a new id, not built in', () => {
    createCategory(db, BOOKS_DRAFT);

    expect(readCategoryRows(db)).toStrictEqual([
      CASH_ROW,
      {
        id: expect.stringMatching(UUID) as unknown,
        name: 'Invented Books',
        colour: 21,
        kind: 'fixed',
        built_in: 0,
      },
    ]);
  });

  it('adds the category last, so that listCategories returns it after the stored ones with builtIn false', () => {
    storeCategory(db, 'cat-invented-b', 'Invented B', 2);
    storeCategory(db, 'cat-invented-a', 'Invented A', 3);

    createCategory(db, BOOKS_DRAFT);

    const categories = listCategories(db);
    expect(categories.map(({ id }) => id).slice(0, 3)).toStrictEqual([
      'cash',
      'cat-invented-b',
      'cat-invented-a',
    ]);
    expect(categories.slice(3)).toStrictEqual([
      {
        id: expect.stringMatching(UUID) as unknown,
        name: 'Invented Books',
        colour: 21,
        kind: 'fixed',
        builtIn: false,
        transactionCount: 0,
        ruleCount: 0,
      },
    ]);
  });

  it.each([
    { case: 'a taken name', draft: { ...BOOKS_DRAFT, name: 'Cash' } },
    { case: 'a taken colour', draft: { ...BOOKS_DRAFT, colour: 10 } },
  ])('accepts $case', ({ draft }) => {
    createCategory(db, draft);

    expect(readCategoryRows(db)).toMatchObject([CASH_ROW, draft]);
  });

  it('gives each new category its own id, also for the same draft twice', () => {
    createCategory(db, BOOKS_DRAFT);
    createCategory(db, BOOKS_DRAFT);

    const ids = listCategories(db).map(({ id }) => id);
    expect(ids).toHaveLength(3);
    expect(ids[1]).toMatch(UUID);
    expect(ids[2]).toMatch(UUID);
    expect(ids[1]).not.toBe(ids[2]);
  });

  it.each([
    { case: 'undefined', request: undefined },
    { case: 'null', request: null },
    { case: 'a string', request: 'Invented Books' },
    { case: 'an empty object', request: {} },
    { case: 'an empty name', request: { ...BOOKS_DRAFT, name: '' } },
    { case: 'an untrimmed name', request: { ...BOOKS_DRAFT, name: ' Books ' } },
    { case: 'the colour 41', request: { ...BOOKS_DRAFT, colour: 41 } },
    { case: 'a colour as a string', request: { ...BOOKS_DRAFT, colour: '21' } },
    { case: 'an unknown kind', request: { ...BOOKS_DRAFT, kind: 'savings' } },
    { case: 'no kind', request: { name: 'Invented Books', colour: 21 } },
  ])('refuses $case: it throws and writes nothing', ({ request }) => {
    storeCategory(db, 'cat-invented-a', 'Invented A');
    const before = readCategoryRows(db);

    expect(() => {
      createCategory(db, request);
    }).toThrow();
    expect(readCategoryRows(db)).toStrictEqual(before);
  });
});
