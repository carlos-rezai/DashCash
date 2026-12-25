import type { DatabaseSync } from 'node:sqlite';
import { isRuleDelete } from '@dashcash/contract';

// Deletes the rule the id names: throws, writing nothing, unless the request
// passes isRuleDelete, and when the id names the Built-in rule. An unknown id
// changes nothing and succeeds.
export function deleteRule(db: DatabaseSync, request: unknown): void {
  if (!isRuleDelete(request)) {
    throw new Error('Refused rules:delete: not a Rule delete');
  }
  const rule = db
    .prepare('SELECT built_in FROM rules WHERE id = ?')
    .get(request.id);
  if (rule?.['built_in'] === 1) {
    throw new Error('Refused rules:delete: the Built-in rule');
  }
  db.prepare('DELETE FROM rules WHERE id = ?').run(request.id);
}
