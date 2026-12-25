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
import { createRule } from './createRule.ts';

// Storing a new Rule (16 design log Q16-Q18, I1) in an in-memory Database with
// the committed Migrations: a request that fails isRuleDraft throws and writes
// nothing, and so does one whose category does not exist; otherwise the rule is
// stored last, with a new id and not built in. Two equal rules are allowed.

let db: DatabaseSync;

beforeEach(() => {
  db = openDatabase(':memory:', MIGRATIONS);
  storeInventedCategories(db);
});

afterEach(() => {
  db.close();
});

// The shape crypto.randomUUID() gives: a version 4 UUID in lower case.
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const COMICS_DRAFT = {
  match: 'contains',
  pattern: 'Invented COMICS GmbH',
  field: 'paypalPurpose',
  categoryId: 'cat-invented-b',
};

describe('createRule', () => {
  it('stores the match, the pattern with its capitals, the field and the category under a new id, not built in, after the stored rules', () => {
    storeInventedRules(db);

    createRule(db, COMICS_DRAFT);

    expect(readRuleRows(db)).toStrictEqual([
      BOOKSHOP_RULE_ROW,
      CASH_RULE_ROW,
      SEEDS_RULE_ROW,
      PLANTS_RULE_ROW,
      {
        id: expect.stringMatching(UUID) as unknown,
        match_type: 'contains',
        pattern: 'Invented COMICS GmbH',
        field: 'paypalPurpose',
        category_id: 'cat-invented-b',
        built_in: 0,
      },
    ]);
  });

  it('adds the rule as the newest, so that listRules returns it first with builtIn false and hits 0', () => {
    storeInventedRules(db);

    createRule(db, COMICS_DRAFT);

    const rules = listRules(db);
    expect(rules[0]).toStrictEqual({
      id: expect.stringMatching(UUID) as unknown,
      match: 'contains',
      pattern: 'Invented COMICS GmbH',
      field: 'paypalPurpose',
      categoryId: 'cat-invented-b',
      builtIn: false,
      hits: 0,
    });
    expect(rules.slice(1).map(({ id }) => id)).toStrictEqual([
      'rule-invented-b',
      'rule-invented-a',
      'rule-invented-d',
      'rule-invented-c',
    ]);
  });

  it('stores the same draft twice as two rules, each under its own id', () => {
    createRule(db, COMICS_DRAFT);
    createRule(db, COMICS_DRAFT);

    const rules = listRules(db);
    expect(rules).toMatchObject([COMICS_DRAFT, COMICS_DRAFT]);
    const [newer, older] = rules.map(({ id }) => id);
    expect(newer).toMatch(UUID);
    expect(older).toMatch(UUID);
    expect(newer).not.toBe(older);
  });

  it.each([
    { case: 'undefined', request: undefined },
    { case: 'null', request: null },
    { case: 'a string', request: 'Invented COMICS GmbH' },
    { case: 'an empty object', request: {} },
    {
      case: 'an unknown match',
      request: { ...COMICS_DRAFT, match: 'startsWith' },
    },
    { case: 'an empty pattern', request: { ...COMICS_DRAFT, pattern: '' } },
    {
      case: 'an untrimmed pattern',
      request: { ...COMICS_DRAFT, pattern: ' Invented Comics ' },
    },
    { case: 'an unknown field', request: { ...COMICS_DRAFT, field: 'iban' } },
    {
      case: 'no category id',
      request: {
        match: 'contains',
        pattern: 'Invented COMICS GmbH',
        field: 'paypalPurpose',
      },
    },
  ])('refuses $case: it throws and writes nothing', ({ request }) => {
    storeInventedRules(db);
    const before = readRuleRows(db);

    expect(() => {
      createRule(db, request);
    }).toThrow();
    expect(readRuleRows(db)).toStrictEqual(before);
  });

  it.each([
    { case: 'an id no category has', categoryId: 'cat-invented-unknown' },
    { case: 'an empty id', categoryId: '' },
  ])(
    'refuses an unknown category, $case: it throws and writes nothing',
    ({ categoryId }) => {
      storeInventedRules(db);
      const before = readRuleRows(db);

      expect(() => {
        createRule(db, { ...COMICS_DRAFT, categoryId });
      }).toThrow();
      expect(readRuleRows(db)).toStrictEqual(before);
    },
  );
});
