import type { DatabaseSync } from 'node:sqlite';
import { isCategoryUpdate } from '@dashcash/contract';

// Changes the category the id names, the Built-in category included: throws,
// writing nothing, unless the request passes isCategoryUpdate and the id names
// a category. It stores the name and the colour, never the kind.
export function updateCategory(db: DatabaseSync, request: unknown): void {
  if (!isCategoryUpdate(request)) {
    throw new Error('Refused categories:update: not a Category update');
  }
  const { changes } = db
    .prepare('UPDATE categories SET name = ?, colour = ? WHERE id = ?')
    .run(request.name, request.colour, request.id);
  if (changes === 0) {
    throw new Error('Refused categories:update: no such category');
  }
}
