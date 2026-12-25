import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../openDatabase/openDatabase.ts';
import { MIGRATIONS } from '../migrations/migrations.ts';
import { listCategories } from '../listCategories/listCategories.ts';
import {
  BOOKS_ROW,
  CASH_ROW,
  GARDEN_ROW,
  readCategoryRows,
  storeInventedCategories,
  WAGES_ROW,
} from '../test-support/categoryRows/categoryRows.ts';
import {
  BOOKSHOP_RULE_ROW,
  CASH_RULE_ROW,
  PLANTS_RULE_ROW,
  readRuleRows,
  SEEDS_RULE_ROW,
  storeInventedRules,
  storeRule,
} from '../test-support/ruleRows/ruleRows.ts';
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
  storeInventedCategories(db);
});

afterEach(() => {
  db.close();
});

const ALL_ROWS = [CASH_ROW, WAGES_ROW, BOOKS_ROW, GARDEN_ROW];

const ALL_RULE_ROWS = [
  BOOKSHOP_RULE_ROW,
  CASH_RULE_ROW,
  SEEDS_RULE_ROW,
  PLANTS_RULE_ROW,
];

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

// The rules of the merged category go to the Replacement category (16 design
// log Q20). Beside the categories, these tests start from the four invented
// rules: one on Books, the built-in one on Cash and two on Garden. A merge that
// moves nothing is given a rule that would move if the rules went before the
// request and the ids are checked.
describe('mergeCategory with rules', () => {
  beforeEach(() => {
    storeInventedRules(db);
  });

  it('moves every rule of the category, unchanged and in order, and deletes the category', () => {
    expect(() => {
      mergeCategory(db, {
        id: 'cat-invented-a',
        replacementId: 'cat-invented-c',
      });
    }).not.toThrow();

    expect(readRuleRows(db)).toStrictEqual([
      BOOKSHOP_RULE_ROW,
      CASH_RULE_ROW,
      { ...SEEDS_RULE_ROW, category_id: 'cat-invented-c' },
      { ...PLANTS_RULE_ROW, category_id: 'cat-invented-c' },
    ]);
    expect(readCategoryRows(db)).toStrictEqual([
      CASH_ROW,
      WAGES_ROW,
      BOOKS_ROW,
    ]);
  });

  it("keeps the replacement's own rules and every other category's, between the moved ones", () => {
    storeRule(db, 'rule-invented-e', 'invented print', 'cat-invented-c');
    storeRule(db, 'rule-invented-f', 'invented library', 'cat-invented-b');

    expect(() => {
      mergeCategory(db, BOOKS_INTO_GARDEN);
    }).not.toThrow();

    expect(readRuleRows(db)).toStrictEqual([
      { ...BOOKSHOP_RULE_ROW, category_id: 'cat-invented-a' },
      CASH_RULE_ROW,
      SEEDS_RULE_ROW,
      PLANTS_RULE_ROW,
      {
        id: 'rule-invented-e',
        match_type: 'exact',
        pattern: 'invented print',
        field: 'merchant',
        category_id: 'cat-invented-c',
        built_in: 0,
      },
      {
        id: 'rule-invented-f',
        match_type: 'exact',
        pattern: 'invented library',
        field: 'merchant',
        category_id: 'cat-invented-a',
        built_in: 0,
      },
    ]);
  });

  // An edit can give the Built-in rule a category other than Cash.
  it('moves a Built-in rule, which stays built in', () => {
    storeRule(
      db,
      'rule-invented-e',
      'Invented Teller',
      'cat-invented-c',
      'contains',
      'merchantAndPurpose',
      1,
    );

    expect(() => {
      mergeCategory(db, {
        id: 'cat-invented-c',
        replacementId: 'cat-invented-a',
      });
    }).not.toThrow();

    expect(readRuleRows(db)).toStrictEqual([
      ...ALL_RULE_ROWS,
      {
        id: 'rule-invented-e',
        match_type: 'contains',
        pattern: 'Invented Teller',
        field: 'merchantAndPurpose',
        category_id: 'cat-invented-a',
        built_in: 1,
      },
    ]);
  });

  it('moves no rule when it refuses the Built-in category', () => {
    expect(() => {
      mergeCategory(db, { id: 'cash', replacementId: 'cat-invented-a' });
    }).toThrow();

    expect(readRuleRows(db)).toStrictEqual(ALL_RULE_ROWS);
  });

  // Both ids are stored ones, so only the guard keeps the rule where it is.
  it('moves no rule when the request fails the guard', () => {
    expect(() => {
      mergeCategory(db, { ...BOOKS_INTO_GARDEN, name: 'Invented Books' });
    }).toThrow();

    expect(readRuleRows(db)).toStrictEqual(ALL_RULE_ROWS);
  });

  // The Database refuses a rule on an unknown category, so this one is stored
  // with foreign keys off: without it, no rule could move at all.
  it('moves no rule for an unknown id, not even one stored on that id', () => {
    db.exec('PRAGMA foreign_keys = OFF');
    storeRule(db, 'rule-invented-e', 'invented stray', 'cat-invented-unknown');
    db.exec('PRAGMA foreign_keys = ON');

    expect(() => {
      mergeCategory(db, { ...BOOKS_INTO_GARDEN, id: 'cat-invented-unknown' });
    }).not.toThrow();

    expect(readRuleRows(db)).toStrictEqual([
      ...ALL_RULE_ROWS,
      {
        id: 'rule-invented-e',
        match_type: 'exact',
        pattern: 'invented stray',
        field: 'merchant',
        category_id: 'cat-invented-unknown',
        built_in: 0,
      },
    ]);
  });

  it('moves no rule for an unknown replacement, and succeeds', () => {
    expect(() => {
      mergeCategory(db, {
        ...BOOKS_INTO_GARDEN,
        replacementId: 'cat-invented-unknown',
      });
    }).not.toThrow();

    expect(readRuleRows(db)).toStrictEqual(ALL_RULE_ROWS);
  });
});
