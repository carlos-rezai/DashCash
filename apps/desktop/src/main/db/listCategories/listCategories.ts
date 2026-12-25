import type { DatabaseSync } from 'node:sqlite';
import type { Category } from '@dashcash/contract';
import { isCategoryColour } from '@dashcash/domain/categories/categoryColours/categoryColours';
import { isCategoryKind } from '@dashcash/domain/categories/categoryKinds/categoryKinds';

// Reads every row of the categories table, in creation order (rowid), so the
// Built-in category comes first. The rule count is the number of stored rules
// that name the Category, the Built-in rule included. The transaction count is
// 0: nothing stored puts a Transaction in a Category yet. A stored value that
// fails its guard throws: values are checked here, never by SQLite.
export function listCategories(db: DatabaseSync): Category[] {
  const rows = db
    .prepare(
      'SELECT id, name, colour, kind, built_in, (SELECT COUNT(*) FROM rules WHERE category_id = categories.id) AS rule_count FROM categories ORDER BY rowid',
    )
    .all();
  return rows.map((row) => {
    const {
      id,
      name,
      colour,
      kind,
      built_in: builtIn,
      rule_count: ruleCount,
    } = row;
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
      ruleCount: Number(ruleCount),
    };
  });
}
