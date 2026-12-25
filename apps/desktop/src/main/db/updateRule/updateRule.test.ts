import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../openDatabase/openDatabase.ts';
import { MIGRATIONS } from '../migrations/migrations.ts';
import { listRules } from '../listRules/listRules.ts';
import { storeInventedCategories } from '../test-support/categoryRows/categoryRows.ts';
import {
  BOOKSHOP_RULE_ROW,
  CASH_RULE_ROW,
  PLANTS_RULE_ROW,
  readRuleRows,
  SEEDS_RULE_ROW,
  storeInventedRules,
} from '../test-support/ruleRows/ruleRows.ts';
import { updateRule } from './updateRule.ts';

// Editing a stored Rule (16 design log Q16, Q18) in an in-memory Database with
// the committed Migrations: a request that fails isRuleUpdate throws and writes
// nothing, and so does an id that names no rule or a category that does not
// exist; otherwise the match, the pattern, the field and the category are
// stored, never whether the rule is built in. Two equal rules are allowed.

let db: DatabaseSync;

// Every test starts from the four invented rules, the updated one neither the
// oldest nor the newest.
beforeEach(() => {
  db = openDatabase(':memory:', MIGRATIONS);
  storeInventedCategories(db);
  storeInventedRules(db);
});

afterEach(() => {
  db.close();
});

// Changes each of the four values of the rule for the seeds.
const BULBS_UPDATE = {
  id: 'rule-invented-a',
  match: 'exact',
  pattern: 'Invented BULBS GmbH',
  field: 'klarnaPurpose',
  categoryId: 'cat-invented-b',
};

const BULBS_RULE_ROW = {
  id: 'rule-invented-a',
  match_type: 'exact',
  pattern: 'Invented BULBS GmbH',
  field: 'klarnaPurpose',
  category_id: 'cat-invented-b',
  built_in: 0,
};

const UNCHANGED_ROWS = [
  BOOKSHOP_RULE_ROW,
  CASH_RULE_ROW,
  SEEDS_RULE_ROW,
  PLANTS_RULE_ROW,
];

describe('updateRule', () => {
  it('stores the match, the pattern with its capitals, the field and the category, and keeps the id, built_in, the other rows and the order', () => {
    updateRule(db, BULBS_UPDATE);

    expect(readRuleRows(db)).toStrictEqual([
      BOOKSHOP_RULE_ROW,
      CASH_RULE_ROW,
      BULBS_RULE_ROW,
      PLANTS_RULE_ROW,
    ]);
  });

  it('keeps built_in also when the request carries another', () => {
    updateRule(db, { ...BULBS_UPDATE, builtIn: true, built_in: 1 });

    expect(readRuleRows(db)).toStrictEqual([
      BOOKSHOP_RULE_ROW,
      CASH_RULE_ROW,
      BULBS_RULE_ROW,
      PLANTS_RULE_ROW,
    ]);
  });

  it('lets listRules return the new values in the same place', () => {
    updateRule(db, BULBS_UPDATE);

    const rules = listRules(db);
    expect(rules.map(({ id }) => id)).toStrictEqual([
      'rule-invented-b',
      'rule-invented-a',
      'rule-invented-d',
      'rule-invented-c',
    ]);
    expect(rules[1]).toStrictEqual({
      ...BULBS_UPDATE,
      builtIn: false,
      hits: 0,
    });
  });

  it.each([
    { case: 'without a builtIn', extra: {} },
    { case: 'with builtIn false', extra: { builtIn: false, built_in: 0 } },
  ])(
    'edits the Built-in rule, which stays built in, for a request $case',
    ({ extra }) => {
      updateRule(db, { ...BULBS_UPDATE, id: 'rule-invented-d', ...extra });

      expect(readRuleRows(db)).toStrictEqual([
        BOOKSHOP_RULE_ROW,
        { ...BULBS_RULE_ROW, id: 'rule-invented-d', built_in: 1 },
        SEEDS_RULE_ROW,
        PLANTS_RULE_ROW,
      ]);
    },
  );

  it('stores an update that makes two rules equal', () => {
    updateRule(db, {
      id: 'rule-invented-a',
      match: 'exact',
      pattern: 'invented plants',
      field: 'klarnaPurpose',
      categoryId: 'cat-invented-a',
    });

    expect(readRuleRows(db)).toStrictEqual([
      BOOKSHOP_RULE_ROW,
      CASH_RULE_ROW,
      { ...PLANTS_RULE_ROW, id: 'rule-invented-a' },
      PLANTS_RULE_ROW,
    ]);
  });

  it.each([
    { case: 'an unknown id', id: 'rule-invented-unknown' },
    { case: 'an empty id', id: '' },
    { case: 'an id in other case', id: 'RULE-INVENTED-A' },
  ])('refuses $case: it throws and writes nothing', ({ id }) => {
    expect(() => {
      updateRule(db, { ...BULBS_UPDATE, id });
    }).toThrow('Refused rules:update: no such rule');

    expect(readRuleRows(db)).toStrictEqual(UNCHANGED_ROWS);
  });

  it.each([
    { case: 'an id no category has', categoryId: 'cat-invented-unknown' },
    { case: 'an empty id', categoryId: '' },
  ])(
    'refuses an unknown category, $case: it throws and writes nothing',
    ({ categoryId }) => {
      expect(() => {
        updateRule(db, { ...BULBS_UPDATE, categoryId });
      }).toThrow();

      expect(readRuleRows(db)).toStrictEqual(UNCHANGED_ROWS);
    },
  );

  it.each([
    { case: 'undefined', request: undefined },
    { case: 'null', request: null },
    { case: 'a string', request: 'rule-invented-a' },
    { case: 'an empty object', request: {} },
    {
      case: 'an unknown match',
      request: { ...BULBS_UPDATE, match: 'startsWith' },
    },
    { case: 'an empty pattern', request: { ...BULBS_UPDATE, pattern: '' } },
    {
      case: 'an untrimmed pattern',
      request: { ...BULBS_UPDATE, pattern: ' Invented Bulbs ' },
    },
    { case: 'an unknown field', request: { ...BULBS_UPDATE, field: 'iban' } },
    {
      case: 'no category id',
      request: {
        id: 'rule-invented-a',
        match: 'exact',
        pattern: 'Invented BULBS GmbH',
        field: 'klarnaPurpose',
      },
    },
    {
      case: 'no id',
      request: {
        match: 'exact',
        pattern: 'Invented BULBS GmbH',
        field: 'klarnaPurpose',
        categoryId: 'cat-invented-b',
      },
    },
    { case: 'a numeric id', request: { ...BULBS_UPDATE, id: 101 } },
  ])('refuses $case: it throws and writes nothing', ({ request }) => {
    expect(() => {
      updateRule(db, request);
    }).toThrow();

    expect(readRuleRows(db)).toStrictEqual(UNCHANGED_ROWS);
  });
});
