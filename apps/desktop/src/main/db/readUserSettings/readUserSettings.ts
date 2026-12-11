import type { DatabaseSync } from 'node:sqlite';
import { isRoute, type UserSettings } from '@dashcash/contract';

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

// Reads every row of the settings table. A row enters the result when its key
// is route or sidebarCompact and its value is JSON that passes that key's
// guard; every other row is left out, as if unset.
export function readUserSettings(db: DatabaseSync): UserSettings {
  const settings: UserSettings = {};
  const rows = db.prepare('SELECT key, value FROM settings').all();
  for (const { key, value } of rows) {
    if (typeof value !== 'string') {
      continue;
    }
    const parsed = parseJson(value);
    if (key === 'route' && isRoute(parsed)) {
      settings.route = parsed;
    } else if (key === 'sidebarCompact' && typeof parsed === 'boolean') {
      settings.sidebarCompact = parsed;
    }
  }
  return settings;
}
