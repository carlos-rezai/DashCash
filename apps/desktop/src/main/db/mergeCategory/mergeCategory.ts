import type { DatabaseSync } from 'node:sqlite';
import { isCategoryMerge } from '@dashcash/contract';
import { runInTransaction } from '../runInTransaction/runInTransaction.ts';

// Deletes the category the id names, as a Category merge: throws, writing
// nothing, unless the request passes isCategoryMerge, and then when the id
// names the Built-in category, whatever the replacement. An unknown id on
// either side changes nothing and succeeds.
export function mergeCategory(db: DatabaseSync, request: unknown): void {
  if (!isCategoryMerge(request)) {
    throw new Error('Refused categories:merge: not a Category merge');
  }
  runInTransaction(db, () => {
    const find = db.prepare('SELECT built_in FROM categories WHERE id = ?');
    const category = find.get(request.id);
    if (category?.['built_in'] === 1) {
      throw new Error('Refused categories:merge: the Built-in category');
    }
    if (
      category === undefined ||
      find.get(request.replacementId) === undefined
    ) {
      return;
    }
    db.prepare('DELETE FROM categories WHERE id = ?').run(request.id);
  });
}
