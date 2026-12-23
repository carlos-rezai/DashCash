import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { isCategoryDraft } from '@dashcash/contract';

// Stores a new category, not built in, with an id from crypto.randomUUID():
// throws, writing nothing, unless the request passes isCategoryDraft. A taken
// name and a taken colour are stored too: the form refuses them, not main.
export function createCategory(db: DatabaseSync, request: unknown): void {
  if (!isCategoryDraft(request)) {
    throw new Error('Refused categories:create: not a Category draft');
  }
  db.prepare(
    `INSERT INTO categories (id, name, colour, kind, built_in)
     VALUES (?, ?, ?, ?, 0)`,
  ).run(randomUUID(), request.name, request.colour, request.kind);
}
