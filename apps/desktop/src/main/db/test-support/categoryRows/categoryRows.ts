import type { DatabaseSync } from 'node:sqlite';

// The `main/db` test harness for the rows of the categories table: stores and
// reads them directly, written around the modules under test.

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
