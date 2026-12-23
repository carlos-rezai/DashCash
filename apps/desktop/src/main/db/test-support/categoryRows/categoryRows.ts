import type { DatabaseSync } from 'node:sqlite';

// The `main/db` test harness for the rows of the categories table: stores and
// reads them directly, written around the modules under test. The rows are
// literals, never read from the Migrations or built from what is stored, so
// that a wrong value on either side fails a test.

// The Built-in category as stored, which every Database starts with.
export const CASH_ROW = {
  id: 'cash',
  name: 'Cash',
  colour: 10,
  kind: 'variable',
  built_in: 1,
};

// The three invented categories as stored by storeInventedCategories.
export const WAGES_ROW = {
  id: 'cat-invented-c',
  name: 'Invented Wages',
  colour: 5,
  kind: 'income',
  built_in: 0,
};

export const BOOKS_ROW = {
  id: 'cat-invented-b',
  name: 'Invented Books',
  colour: 21,
  kind: 'fixed',
  built_in: 0,
};

export const GARDEN_ROW = {
  id: 'cat-invented-a',
  name: 'Invented Garden',
  colour: 28,
  kind: 'variable',
  built_in: 0,
};

// Stores Wages, Books and Garden, in this order.
export function storeInventedCategories(db: DatabaseSync): void {
  storeCategory(db, 'cat-invented-c', 'Invented Wages', 5, 'income');
  storeCategory(db, 'cat-invented-b', 'Invented Books', 21, 'fixed');
  storeCategory(db, 'cat-invented-a', 'Invented Garden', 28, 'variable');
}

// Stores a category that is not built in. SQLite checks no value, so a test
// can store a colour or a kind the domain does not have.
export function storeCategory(
  db: DatabaseSync,
  id: string,
  name: string,
  colour = 1,
  kind = 'variable',
): void {
  db.prepare(
    'INSERT INTO categories (id, name, colour, kind, built_in) VALUES (?, ?, ?, ?, 0)',
  ).run(id, name, colour, kind);
}

// Every row of the categories table as stored, in creation order.
export function readCategoryRows(db: DatabaseSync): Record<string, unknown>[] {
  return db
    .prepare(
      'SELECT id, name, colour, kind, built_in FROM categories ORDER BY rowid',
    )
    .all()
    .map((row) => ({ ...row }));
}
