import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../openDatabase/openDatabase.ts';
import { MIGRATIONS } from '../migrations/migrations.ts';
import {
  storeCategory,
  storeInventedCategories,
} from '../test-support/categoryRows/categoryRows.ts';
import {
  storeInventedRules,
  storeRule,
} from '../test-support/ruleRows/ruleRows.ts';
import { listCategories } from './listCategories.ts';

// Reading the stored Categories (13 design log Q13–Q15) from an in-memory Database
// with the committed Migrations: the Built-in category Cash first, then every
// other one in creation order, both counts 0 while no Rule is stored.

let db: DatabaseSync;

// Each Category's id with its rule count, in the order listed.
function readRuleCounts(database: DatabaseSync): [string, number][] {
  return listCategories(database).map(({ id, ruleCount }) => [id, ruleCount]);
}

beforeEach(() => {
  db = openDatabase(':memory:', MIGRATIONS);
});

afterEach(() => {
  db.close();
});

describe('listCategories', () => {
  it('reads a new Database as the Built-in category Cash alone', () => {
    expect(listCategories(db)).toStrictEqual([
      {
        id: 'cash',
        name: 'Cash',
        colour: 10,
        kind: 'variable',
        builtIn: true,
        transactionCount: 0,
        ruleCount: 0,
      },
    ]);
  });

  it('returns Cash first, then the others in full in creation order, not by id or name, with builtIn true for Cash alone and both counts 0', () => {
    storeCategory(db, 'cat-invented-c', 'Zeta', 40, 'fixed');
    storeCategory(db, 'cat-invented-a', 'Beta', 1, 'income');
    storeCategory(db, 'cat-invented-b', 'Alpha', 23, 'variable');

    expect(listCategories(db)).toStrictEqual([
      {
        id: 'cash',
        name: 'Cash',
        colour: 10,
        kind: 'variable',
        builtIn: true,
        transactionCount: 0,
        ruleCount: 0,
      },
      {
        id: 'cat-invented-c',
        name: 'Zeta',
        colour: 40,
        kind: 'fixed',
        builtIn: false,
        transactionCount: 0,
        ruleCount: 0,
      },
      {
        id: 'cat-invented-a',
        name: 'Beta',
        colour: 1,
        kind: 'income',
        builtIn: false,
        transactionCount: 0,
        ruleCount: 0,
      },
      {
        id: 'cat-invented-b',
        name: 'Alpha',
        colour: 23,
        kind: 'variable',
        builtIn: false,
        transactionCount: 0,
        ruleCount: 0,
      },
    ]);
  });

  it('keeps Cash first and built in once it is renamed and recoloured', () => {
    storeCategory(db, 'cat-invented-a', 'Alpha');
    db.exec(
      "UPDATE categories SET name = 'Zeta', colour = 5 WHERE id = 'cash'",
    );

    expect(listCategories(db)).toMatchObject([
      { name: 'Zeta', colour: 5, builtIn: true },
      { name: 'Alpha', colour: 1, builtIn: false },
    ]);
  });

  // The stored Rules that name each Category (16 design log Q20).
  describe('the rule counts', () => {
    it('counts the Rules of each Category, several, one or none, and keeps the creation order and every other value', () => {
      storeInventedCategories(db);
      storeInventedRules(db);

      expect(listCategories(db)).toStrictEqual([
        {
          id: 'cash',
          name: 'Cash',
          colour: 10,
          kind: 'variable',
          builtIn: true,
          transactionCount: 0,
          ruleCount: 1,
        },
        {
          id: 'cat-invented-c',
          name: 'Invented Wages',
          colour: 5,
          kind: 'income',
          builtIn: false,
          transactionCount: 0,
          ruleCount: 0,
        },
        {
          id: 'cat-invented-b',
          name: 'Invented Books',
          colour: 21,
          kind: 'fixed',
          builtIn: false,
          transactionCount: 0,
          ruleCount: 1,
        },
        {
          id: 'cat-invented-a',
          name: 'Invented Garden',
          colour: 28,
          kind: 'variable',
          builtIn: false,
          transactionCount: 0,
          ruleCount: 2,
        },
      ]);
    });

    it('counts the Built-in rule like any other Rule of its Category', () => {
      storeRule(db, 'rule-invented-x', 'invented kiosk', 'cash');
      storeRule(
        db,
        'rule-invented-y',
        'Invented Cash Machine',
        'cash',
        'contains',
        'merchantAndPurpose',
        1,
      );

      expect(readRuleCounts(db)).toStrictEqual([['cash', 2]]);
    });

    it('counts a stored Rule for its new Category once it was moved there', () => {
      storeInventedCategories(db);
      storeInventedRules(db);

      const before = readRuleCounts(db);
      db.exec(
        "UPDATE rules SET category_id = 'cat-invented-c' WHERE id = 'rule-invented-a'",
      );
      const after = readRuleCounts(db);

      expect({ before, after }).toStrictEqual({
        before: [
          ['cash', 1],
          ['cat-invented-c', 0],
          ['cat-invented-b', 1],
          ['cat-invented-a', 2],
        ],
        after: [
          ['cash', 1],
          ['cat-invented-c', 1],
          ['cat-invented-b', 1],
          ['cat-invented-a', 1],
        ],
      });
    });
  });

  // A malformed stored row rejects, which leads to the error state (13 design
  // log Q13). SQLite checks no value, so the rows are written around the types.
  describe('a malformed stored row', () => {
    it.each([0, 41, 1.5])(
      'rejects a category of the colour %d, which is no Category colour',
      (colour) => {
        storeCategory(db, 'cat-invented-a', 'Alpha', colour);

        expect(() => listCategories(db)).toThrow(
          'A stored category is malformed',
        );
      },
    );

    it('rejects a category whose kind is not a Category kind', () => {
      storeCategory(db, 'cat-invented-a', 'Alpha', 1, 'savings');

      expect(() => listCategories(db)).toThrow(
        'A stored category is malformed',
      );
    });
  });
});
