import type { DatabaseSync } from 'node:sqlite';
import type { Category } from '@dashcash/contract';
import { isCategoryColour } from '@dashcash/domain/categories/categoryColours/categoryColours';
import { isCategoryKind } from '@dashcash/domain/categories/categoryKinds/categoryKinds';

// Reads every row of the categories table, in creation order (rowid), so the
// Built-in category comes first. Both counts are 0: nothing stored uses a
// Category yet. A stored value that fails its guard throws: values are checked
// here, never by SQLite.
export function listCategories(db: DatabaseSync): Category[] {
  const rows = db
    .prepare(
      'SELECT id, name, colour, kind, built_in FROM categories ORDER BY rowid',
    )
    .all();
  return rows.map((row) => {
    const { id, name, colour, kind, built_in: builtIn } = row;
    if (
      typeof id !== 'string' ||
      typeof name !== 'string' ||
      !isCategoryColour(colour) ||
      !isCategoryKind(kind)
    ) {
      throw new TypeError('A stored category is malformed');
    }
    return {
      id,
      name,
      colour,
      kind,
      builtIn: builtIn === 1,
      transactionCount: 0,
      ruleCount: 0,
    };
  });
}
