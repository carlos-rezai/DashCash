import type { DatabaseSync } from 'node:sqlite';
import { isAccountDelete } from '@dashcash/contract';

// Deletes the account the id names: throws, writing nothing, unless the
// request passes isAccountDelete. Its Balance corrections go with it (the
// foreign key cascades) and a credit card settled from it keeps no Settlement
// account (the foreign key sets it to NULL). An unknown id changes nothing and
// succeeds.
export function deleteAccount(db: DatabaseSync, request: unknown): void {
  if (!isAccountDelete(request)) {
    throw new Error('Refused accounts:delete: not an Account delete');
  }
  db.prepare('DELETE FROM accounts WHERE id = ?').run(request.id);
}
