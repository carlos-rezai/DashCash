import type { DatabaseSync } from 'node:sqlite';
import { isUserSettings } from '@dashcash/contract';

// Writes the User settings a request carries: throws, writing nothing, unless
// the request passes isUserSettings; otherwise upserts each present key with
// its value as JSON, in one transaction. A key holding undefined is absent and
// writes nothing, so no User setting is cleared.
export function writeUserSettings(db: DatabaseSync, request: unknown): void {
  if (!isUserSettings(request)) {
    throw new Error('Refused settings:write: not User settings');
  }
  const upsert = db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ' +
      'ON CONFLICT(key) DO UPDATE SET value = excluded.value',
  );
  db.exec('BEGIN');
  try {
    if (request.route !== undefined) {
      upsert.run('route', JSON.stringify(request.route));
    }
    if (request.sidebarCompact !== undefined) {
      upsert.run('sidebarCompact', JSON.stringify(request.sidebarCompact));
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
