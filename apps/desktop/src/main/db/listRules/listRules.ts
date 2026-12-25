import type { DatabaseSync } from 'node:sqlite';
import type { Rule } from '@dashcash/contract';
import { isRuleField } from '@dashcash/domain/rules/ruleFields/ruleFields';
import { isRuleMatch } from '@dashcash/domain/rules/ruleMatches/ruleMatches';

// Reads every row of the rules table, newest first (rowid). Hits are 0: nothing
// stored counts them yet. A stored value that fails its guard throws: values
// are checked here, never by SQLite.
export function listRules(db: DatabaseSync): Rule[] {
  const rows = db
    .prepare(
      'SELECT id, match_type, pattern, field, category_id, built_in FROM rules ORDER BY rowid DESC',
    )
    .all();
  return rows.map((row) => {
    const {
      id,
      match_type: match,
      pattern,
      field,
      category_id: categoryId,
      built_in: builtIn,
    } = row;
    if (
      typeof id !== 'string' ||
      !isRuleMatch(match) ||
      typeof pattern !== 'string' ||
      !isRuleField(field) ||
      typeof categoryId !== 'string'
    ) {
      throw new TypeError('A stored rule is malformed');
    }
    return {
      id,
      match,
      pattern,
      field,
      categoryId,
      builtIn: builtIn === 1,
      hits: 0,
    };
  });
}
