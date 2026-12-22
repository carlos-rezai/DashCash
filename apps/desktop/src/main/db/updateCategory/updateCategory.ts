import type { DatabaseSync } from 'node:sqlite';
import { isCategoryUpdate } from '@dashcash/contract';

// Changes the category the id names, the Built-in category included: throws,
// writing nothing, unless the request passes isCategoryUpdate. It stores the
// name and the colour, never the kind. An unknown id changes nothing and
// succeeds.
export function updateCategory(db: DatabaseSync, request: unknown): void {
  if (!isCategoryUpdate(request)) {
    throw new Error('Refused categories:update: not a Category update');
  }
  db.prepare('UPDATE categories SET name = ?, colour = ? WHERE id = ?').run(
    request.name,
    request.colour,
    request.id,
  );
}
