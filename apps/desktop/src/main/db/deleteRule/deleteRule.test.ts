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
  storeRule,
} from '../test-support/ruleRows/ruleRows.ts';
import { deleteRule } from './deleteRule.ts';

// Deleting a stored Rule (16 design log Q16, Q18) in an in-memory Database with
// the committed Migrations: a request that fails isRuleDelete throws and writes
// nothing, and so does the id of the Built-in rule, known by its stored
// built_in alone; otherwise the rule the id names is deleted. An unknown id
// changes nothing and succeeds.

let db: DatabaseSync;

// Every test starts from the four invented rules, the built-in one neither the
// oldest nor the newest.
beforeEach(() => {
  db = openDatabase(':memory:', MIGRATIONS);
  storeInventedCategories(db);
  storeInventedRules(db);
});

afterEach(() => {
  db.close();
});

const UNCHANGED_ROWS = [
  BOOKSHOP_RULE_ROW,
  CASH_RULE_ROW,
  SEEDS_RULE_ROW,
  PLANTS_RULE_ROW,
];

describe('deleteRule', () => {
  it.each([
    {
      case: 'the oldest rule',
      id: 'rule-invented-c',
      kept: [CASH_RULE_ROW, SEEDS_RULE_ROW, PLANTS_RULE_ROW],
    },
    {
      case: 'a rule between others, whose category has another rule',
      id: 'rule-invented-a',
      kept: [BOOKSHOP_RULE_ROW, CASH_RULE_ROW, PLANTS_RULE_ROW],
    },
    {
      case: 'the newest rule',
      id: 'rule-invented-b',
      kept: [BOOKSHOP_RULE_ROW, CASH_RULE_ROW, SEEDS_RULE_ROW],
    },
  ])('deletes $case and keeps the others in order', ({ id, kept }) => {
    deleteRule(db, { id });

    expect(readRuleRows(db)).toStrictEqual(kept);
  });

  it('lets listRules return the others, newest first', () => {
    deleteRule(db, { id: 'rule-invented-a' });

    expect(listRules(db).map(({ id }) => id)).toStrictEqual([
      'rule-invented-b',
      'rule-invented-d',
      'rule-invented-c',
    ]);
  });

  it('refuses the Built-in rule: it throws and keeps every rule', () => {
    expect(() => {
      deleteRule(db, { id: 'rule-invented-d' });
    }).toThrow();

    expect(readRuleRows(db)).toStrictEqual(UNCHANGED_ROWS);
  });

  // The Built-in rule can be edited, so nothing but its built_in tells it from
  // another rule.
  it('refuses a Built-in rule with the values of an ordinary rule, stored last', () => {
    storeRule(
      db,
      'rule-invented-e',
      'invented bookshop',
      'cat-invented-b',
      'exact',
      'merchant',
      1,
    );

    expect(() => {
      deleteRule(db, { id: 'rule-invented-e' });
    }).toThrow();

    expect(readRuleRows(db)).toStrictEqual([
      ...UNCHANGED_ROWS,
      { ...BOOKSHOP_RULE_ROW, id: 'rule-invented-e', built_in: 1 },
    ]);
  });

  it('deletes a rule with the values of the Built-in rule that is not built in', () => {
    storeRule(
      db,
      'rule-invented-e',
      'Invented Cash Machine',
      'cash',
      'contains',
      'merchantAndPurpose',
    );

    deleteRule(db, { id: 'rule-invented-e' });

    expect(readRuleRows(db)).toStrictEqual(UNCHANGED_ROWS);
  });

  it.each([
    { case: 'an id no rule has', id: 'rule-invented-unknown' },
    { case: 'an empty id', id: '' },
    { case: 'an id in other case', id: 'RULE-INVENTED-A' },
    { case: 'the id of a category with rules', id: 'cat-invented-a' },
  ])('changes nothing and succeeds for $case', ({ id }) => {
    expect(() => {
      deleteRule(db, { id });
    }).not.toThrow();

    expect(readRuleRows(db)).toStrictEqual(UNCHANGED_ROWS);
  });

  it.each([
    { case: 'undefined', request: undefined },
    { case: 'null', request: null },
    { case: 'the id as a string', request: 'rule-invented-a' },
    { case: 'an empty object', request: {} },
    { case: 'a null id', request: { id: null } },
    { case: 'a numeric id', request: { id: 101 } },
    { case: 'an id in an array', request: { id: ['rule-invented-a'] } },
    {
      case: 'an id with a key beside it',
      request: { id: 'rule-invented-a', pattern: 'INVENTED SEEDS' },
    },
    {
      case: 'a Rule update',
      request: {
        id: 'rule-invented-a',
        match: 'contains',
        pattern: 'INVENTED SEEDS',
        field: 'paypalPurpose',
        categoryId: 'cat-invented-a',
      },
    },
    { case: 'an array holding a delete', request: [{ id: 'rule-invented-a' }] },
    {
      case: 'an array carrying the id',
      request: Object.assign([], { id: 'rule-invented-a' }),
    },
  ])('refuses $case: it throws and writes nothing', ({ request }) => {
    expect(() => {
      deleteRule(db, request);
    }).toThrow();

    expect(readRuleRows(db)).toStrictEqual(UNCHANGED_ROWS);
  });
});
