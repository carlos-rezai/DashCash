import type { DatabaseSync } from 'node:sqlite';

// The `main/db` test harness for the rows of the rules table: stores and reads
// them directly, written around the modules under test. The rows are literals,
// never built from what is stored, so that a wrong value on either side fails
// a test. Their categories are Cash and those of storeInventedCategories,
// which a test stores first.

// The four invented rules as stored by storeInventedRules: one on Books, the
// built-in one on Cash and two on Garden. Wages has none.
export const BOOKSHOP_RULE_ROW = {
  id: 'rule-invented-c',
  match_type: 'exact',
  pattern: 'invented bookshop',
  field: 'merchant',
  category_id: 'cat-invented-b',
  built_in: 0,
};

export const CASH_RULE_ROW = {
  id: 'rule-invented-d',
  match_type: 'contains',
  pattern: 'Invented Cash Machine',
  field: 'merchantAndPurpose',
  category_id: 'cash',
  built_in: 1,
};

export const SEEDS_RULE_ROW = {
  id: 'rule-invented-a',
  match_type: 'contains',
  pattern: 'INVENTED SEEDS',
  field: 'paypalPurpose',
  category_id: 'cat-invented-a',
  built_in: 0,
};

export const PLANTS_RULE_ROW = {
  id: 'rule-invented-b',
  match_type: 'exact',
  pattern: 'invented plants',
  field: 'klarnaPurpose',
  category_id: 'cat-invented-a',
  built_in: 0,
};

// Stores the rules for the bookshop, cash, seeds and plants, in this order.
export function storeInventedRules(db: DatabaseSync): void {
  storeRule(db, 'rule-invented-c', 'invented bookshop', 'cat-invented-b');
  storeRule(
    db,
    'rule-invented-d',
    'Invented Cash Machine',
    'cash',
    'contains',
    'merchantAndPurpose',
    1,
  );
  storeRule(
    db,
    'rule-invented-a',
    'INVENTED SEEDS',
    'cat-invented-a',
    'contains',
    'paypalPurpose',
  );
  storeRule(
    db,
    'rule-invented-b',
    'invented plants',
    'cat-invented-a',
    'exact',
    'klarnaPurpose',
  );
}

// Stores a rule, by default an exact one on the merchant that is not built in.
// No value is checked here, so a test can store a match or a field the domain
// does not have.
export function storeRule(
  db: DatabaseSync,
  id: string,
  pattern: string,
  categoryId: string,
  matchType = 'exact',
  field = 'merchant',
  builtIn = 0,
): void {
  db.prepare(
    'INSERT INTO rules (id, match_type, pattern, field, category_id, built_in) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(id, matchType, pattern, field, categoryId, builtIn);
}

// Every row of the rules table as stored, in creation order.
export function readRuleRows(db: DatabaseSync): Record<string, unknown>[] {
  return db
    .prepare(
      'SELECT id, match_type, pattern, field, category_id, built_in FROM rules ORDER BY rowid',
    )
    .all()
    .map((row) => ({ ...row }));
}
