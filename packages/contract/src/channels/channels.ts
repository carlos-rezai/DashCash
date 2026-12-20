// The Contract: every Channel the page may send on, with its request and
// response. It imports only the domain's types.

import type { AccountType } from '@dashcash/domain/accounts/accountTypes/accountTypes';
import type { Cents } from '@dashcash/domain/money/cents/cents';

export type AppInfo = { version: string };

// An account as the page reads it: its Balance today, its Goal and its
// Settlement account's id, null when it has none.
export type Account = {
  id: string;
  name: string;
  type: AccountType;
  balanceToday: Cents;
  goal: Cents;
  settledFrom: string | null;
};

export type ChannelMap = {
  'app:info': { request: undefined; response: AppInfo };
  'settings:read': { request: undefined; response: UserSettings };
  'settings:write': { request: UserSettings; response: undefined };
  'accounts:list': { request: undefined; response: Account[] };
};

export type Channel = keyof ChannelMap;

// The runtime list of the Channels; a missing one fails the type check.
const CHANNEL_SET = {
  'app:info': true,
  'settings:read': true,
  'settings:write': true,
  'accounts:list': true,
} as const satisfies Record<Channel, true>;

export const CHANNELS = Object.keys(CHANNEL_SET) as Channel[];

export function isChannel(value: unknown): value is Channel {
  return typeof value === 'string' && CHANNELS.includes(value as Channel);
}

// The Page ids, in the Sidebar's order: the pages the app can show.
export const PAGE_IDS = [
  'dashboard',
  'accounts',
  'import',
  'compare',
  'categories',
  'uncategorised',
  'settings',
] as const;

export type PageId = (typeof PAGE_IDS)[number];

// Where the app is: a Page id and an account, '' for none.
export type Route = { page: PageId; accountId: string };

export function isPageId(value: unknown): value is PageId {
  return PAGE_IDS.some((pageId) => pageId === value);
}

// A Route has exactly the keys page and accountId, no more.
export function isRoute(value: unknown): value is Route {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const keys = Object.keys(value);
  return (
    keys.length === 2 &&
    keys.includes('page') &&
    keys.includes('accountId') &&
    'page' in value &&
    isPageId(value.page) &&
    'accountId' in value &&
    typeof value.accountId === 'string'
  );
}

// The User settings the page may read; a field is absent when unset.
export type UserSettings = { route?: Route; sidebarCompact?: boolean };

function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean';
}

// One guard per User setting, keyed by the setting's name, in the order the
// settings are stored. Typed against UserSettings: a missing key, an extra key
// or a guard of the wrong type fails the type check.
export const USER_SETTING_GUARDS: {
  [K in keyof Required<UserSettings>]: (
    value: unknown,
  ) => value is Required<UserSettings>[K];
} = {
  route: isRoute,
  sidebarCompact: isBoolean,
};

// True only for the own keys of USER_SETTING_GUARDS, never for a name on
// Object.prototype.
export function isUserSettingKey(key: string): key is keyof UserSettings {
  return Object.hasOwn(USER_SETTING_GUARDS, key);
}

// A settings:write request: only route and sidebarCompact, each absent,
// undefined or passing its guard. Every key's value is read by name, so an
// inherited or non-enumerable value is checked too.
export function isUserSettings(value: unknown): value is UserSettings {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const settings = value as Record<string, unknown>;
  if (!Object.keys(settings).every(isUserSettingKey)) {
    return false;
  }
  return (Object.keys(USER_SETTING_GUARDS) as (keyof UserSettings)[]).every(
    (key) => {
      const setting = settings[key];
      return setting === undefined || USER_SETTING_GUARDS[key](setting);
    },
  );
}

// What the Preload exposes to the page as `window.dashcash`.
export type DashCashBridge = {
  invoke<C extends Channel>(
    channel: C,
    request: ChannelMap[C]['request'],
  ): Promise<ChannelMap[C]['response']>;
};
