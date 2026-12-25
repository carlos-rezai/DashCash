import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../openDatabase/openDatabase.ts';
import { MIGRATIONS } from '../migrations/migrations.ts';
import { storeInventedCategories } from '../test-support/categoryRows/categoryRows.ts';
import {
  storeInventedRules,
  storeRule,
} from '../test-support/ruleRows/ruleRows.ts';
import { listRules } from './listRules.ts';

// Reading the stored Rules (16 design log Q15, Q16, Q19) from an in-memory
// Database with the committed Migrations: the newest first, Hits 0.

let db: DatabaseSync;

beforeEach(() => {
  db = openDatabase(':memory:', MIGRATIONS);
});

afterEach(() => {
  db.close();
});

describe('listRules', () => {
  it('reads a new Database as no Rule', () => {
    expect(listRules(db)).toStrictEqual([]);
  });

  it('returns every Rule in full as stored, newest first, not by id or pattern, with builtIn true for the Built-in rule alone and hits 0', () => {
    storeInventedCategories(db);
    storeInventedRules(db);

    expect(listRules(db)).toStrictEqual([
      {
        id: 'rule-invented-b',
        match: 'exact',
        pattern: 'invented plants',
        field: 'klarnaPurpose',
        categoryId: 'cat-invented-a',
        builtIn: false,
        hits: 0,
      },
      {
        id: 'rule-invented-a',
        match: 'contains',
        pattern: 'INVENTED SEEDS',
        field: 'paypalPurpose',
        categoryId: 'cat-invented-a',
        builtIn: false,
        hits: 0,
      },
      {
        id: 'rule-invented-d',
        match: 'contains',
        pattern: 'Invented Cash Machine',
        field: 'merchantAndPurpose',
        categoryId: 'cash',
        builtIn: true,
        hits: 0,
      },
      {
        id: 'rule-invented-c',
        match: 'exact',
        pattern: 'invented bookshop',
        field: 'merchant',
        categoryId: 'cat-invented-b',
        builtIn: false,
        hits: 0,
      },
    ]);
  });

  // A malformed stored row rejects, which leads to the error state. SQLite
  // checks no value, so the rows are written around the types.
  describe('a malformed stored row', () => {
    it('rejects a rule whose match is not a Rule match', () => {
      storeRule(db, 'rule-invented-x', 'invented pattern', 'cash', 'regex');

      expect(() => listRules(db)).toThrow('A stored rule is malformed');
    });

    it('rejects a rule whose field is not a Rule field', () => {
      storeRule(
        db,
        'rule-invented-x',
        'invented pattern',
        'cash',
        'exact',
        'purpose',
      );

      expect(() => listRules(db)).toThrow('A stored rule is malformed');
    });
  });
});
