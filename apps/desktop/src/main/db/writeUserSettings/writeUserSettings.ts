import type { DatabaseSync } from 'node:sqlite';
import {
  isUserSettingKey,
  isUserSettings,
  USER_SETTING_GUARDS,
} from '@dashcash/contract';
import { runInTransaction } from '../runInTransaction/runInTransaction.ts';

// Writes the User settings a request carries: throws, writing nothing, unless
// the request passes isUserSettings; otherwise upserts each present key, in the
// order of USER_SETTING_GUARDS, with its value as JSON, in one transaction. A
// key holding undefined is absent and writes nothing, so no User setting is
// cleared.
export function writeUserSettings(db: DatabaseSync, request: unknown): void {
  if (!isUserSettings(request)) {
    throw new Error('Refused settings:write: not User settings');
  }
  const upsert = db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ' +
      'ON CONFLICT(key) DO UPDATE SET value = excluded.value',
  );
  runInTransaction(db, () => {
    for (const key of Object.keys(USER_SETTING_GUARDS)) {
      if (isUserSettingKey(key) && request[key] !== undefined) {
        upsert.run(key, JSON.stringify(request[key]));
      }
    }
  });
}
