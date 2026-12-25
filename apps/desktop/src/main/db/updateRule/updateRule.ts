import type { DatabaseSync } from 'node:sqlite';
import { isRuleUpdate } from '@dashcash/contract';

// Changes the rule the id names, the Built-in rule included: throws, writing
// nothing, unless the request passes isRuleUpdate and the id names a rule. It
// stores the match, the pattern, the field and the category, never whether the
// rule is built in. A category that does not exist is refused by the foreign
// key. Two equal rules are allowed.
export function updateRule(db: DatabaseSync, request: unknown): void {
  if (!isRuleUpdate(request)) {
    throw new Error('Refused rules:update: not a Rule update');
  }
  const { changes } = db
    .prepare(
      `UPDATE rules SET match_type = ?, pattern = ?, field = ?, category_id = ?
       WHERE id = ?`,
    )
    .run(
      request.match,
      request.pattern,
      request.field,
      request.categoryId,
      request.id,
    );
  if (changes === 0) {
    throw new Error('Refused rules:update: no such rule');
  }
}
