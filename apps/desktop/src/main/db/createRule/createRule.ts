import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { isRuleDraft } from '@dashcash/contract';

// Stores a new rule, not built in, with an id from crypto.randomUUID(): throws,
// writing nothing, unless the request passes isRuleDraft. A category that does
// not exist is refused by the foreign key. Two equal rules are allowed.
export function createRule(db: DatabaseSync, request: unknown): void {
  if (!isRuleDraft(request)) {
    throw new Error('Refused rules:create: not a Rule draft');
  }
  db.prepare(
    `INSERT INTO rules (id, match_type, pattern, field, category_id, built_in)
     VALUES (?, ?, ?, ?, ?, 0)`,
  ).run(
    randomUUID(),
    request.match,
    request.pattern,
    request.field,
    request.categoryId,
  );
}
