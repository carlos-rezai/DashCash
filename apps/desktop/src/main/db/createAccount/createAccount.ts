import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { isAccountDraft } from '@dashcash/contract';

// Stores a new account with an id from crypto.randomUUID(): throws, writing
// nothing, unless the request passes isAccountDraft. Its Anchor is the Balance
// today given, its Anchor day is Today. A Settlement account that names no
// account is refused by the foreign key, so the insert throws and nothing is
// written.
export function createAccount(db: DatabaseSync, request: unknown): void {
  if (!isAccountDraft(request)) {
    throw new Error('Refused accounts:create: not an Account draft');
  }
  db.prepare(
    `INSERT INTO accounts
       (id, name, type, anchor_cents, anchor_day, goal_cents, settled_from)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    randomUUID(),
    request.name,
    request.type,
    request.balanceToday,
    request.today,
    request.goal,
    request.settledFrom,
  );
}
