import type { DatabaseSync } from 'node:sqlite';
import {
  isUserSettingKey,
  USER_SETTING_GUARDS,
  type UserSettings,
} from '@dashcash/contract';

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

// Reads every row of the settings table. A row enters the result when its key
// is a User setting's and its value is JSON that passes that key's guard;
// every other row is left out, as if unset.
export function readUserSettings(db: DatabaseSync): UserSettings {
  const settings: Record<string, unknown> = {};
  const rows = db.prepare('SELECT key, value FROM settings').all();
  for (const { key, value } of rows) {
    if (
      typeof key !== 'string' ||
      typeof value !== 'string' ||
      !isUserSettingKey(key)
    ) {
      continue;
    }
    const parsed = parseJson(value);
    if (USER_SETTING_GUARDS[key](parsed)) {
      settings[key] = parsed;
    }
  }
  return settings;
}
