import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as contractByName from '@dashcash/contract';
import type { AccountType } from '@dashcash/domain/accounts/accountTypes/accountTypes';
import type { Cents } from '@dashcash/domain/money/cents/cents';
import {
  CHANNELS,
  PAGE_IDS,
  isChannel,
  isPageId,
  isRoute,
  isUserSettingKey,
  isUserSettings,
  USER_SETTING_GUARDS,
  type Account,
  type ChannelMap,
  type PageId,
  type Route,
  type UserSettings,
} from './channels.ts';

// The Contract (design log Q19–Q21, Q23): the Channels the page may send on,
// as a runtime list, and the guard the Bridge checks a channel with.

// The seven Page ids, in the Sidebar's order (design log Q22).
const LISTED_PAGE_IDS = [
  'dashboard',
  'accounts',
  'import',
  'compare',
  'categories',
  'uncategorised',
  'settings',
] as const;

// Typecheck fails when PAGE_IDS is not this readonly tuple, or PageId is not
// derived from it.
type Exactly<Actual, Expected> = [Actual] extends [Expected]
  ? [Expected] extends [Actual]
    ? true
    : false
  : false;
const PAGE_IDS_IS_THE_TUPLE: Exactly<typeof PAGE_IDS, typeof LISTED_PAGE_IDS> =
  true;
const PAGE_ID_IS_DERIVED: Exactly<PageId, (typeof PAGE_IDS)[number]> = true;
const PAGE_ID_IS_THE_SEVEN: Exactly<PageId, (typeof LISTED_PAGE_IDS)[number]> =
  true;

// Typecheck fails when UserSettings or the settings:read Channel differ from
// the Contract of 08 (design log Q36, A3).
const USER_SETTINGS_ARE_THE_TWO: Exactly<
  UserSettings,
  { route?: Route; sidebarCompact?: boolean }
> = true;
const SETTINGS_READ_IS_TYPED: Exactly<
  ChannelMap['settings:read'],
  { request: undefined; response: UserSettings }
> = true;

// Typecheck fails when the settings:write Channel differs from the Contract
// of 08 (design log Q36, A3).
const SETTINGS_WRITE_IS_TYPED: Exactly<
  ChannelMap['settings:write'],
  { request: UserSettings; response: undefined }
> = true;

// Typecheck fails when Account or the accounts:list Channel differ from the
// Contract of 11 (design log Q28, A6): the type and the money come from the
// domain.
const ACCOUNT_IS_TYPED: Exactly<
  Account,
  {
    id: string;
    name: string;
    type: AccountType;
    balanceToday: Cents;
    goal: Cents;
    settledFrom: string | null;
  }
> = true;
const ACCOUNTS_LIST_IS_TYPED: Exactly<
  ChannelMap['accounts:list'],
  { request: undefined; response: Account[] }
> = true;

describe('PAGE_IDS', () => {
  it('holds exactly the seven Page ids, in the Sidebar order, as a readonly tuple PageId is derived from', () => {
    expect(PAGE_IDS_IS_THE_TUPLE).toBe(true);
    expect(PAGE_ID_IS_DERIVED).toBe(true);
    expect(PAGE_ID_IS_THE_SEVEN).toBe(true);
    expect(PAGE_IDS).toEqual(LISTED_PAGE_IDS);
  });

  it('is exported by the @dashcash/contract package', () => {
    expect(contractByName.PAGE_IDS).toEqual(LISTED_PAGE_IDS);
    expect(contractByName.PAGE_IDS).toBe(PAGE_IDS);
  });
});

describe('CHANNELS', () => {
  it('lists app:info, settings:read, settings:write and accounts:list', () => {
    expect(CHANNELS).toEqual([
      'app:info',
      'settings:read',
      'settings:write',
      'accounts:list',
    ]);
  });

  it('types accounts:list as no request and the Accounts as response', () => {
    expect(ACCOUNT_IS_TYPED).toBe(true);
    expect(ACCOUNTS_LIST_IS_TYPED).toBe(true);
    expect(isChannel('accounts:list')).toBe(true);
  });

  it('types settings:read as no request and the User settings as response', () => {
    expect(USER_SETTINGS_ARE_THE_TWO).toBe(true);
    expect(SETTINGS_READ_IS_TYPED).toBe(true);
    expect(isChannel('settings:read')).toBe(true);
  });

  it('types settings:write as the User settings as request and no response', () => {
    expect(SETTINGS_WRITE_IS_TYPED).toBe(true);
    expect(isChannel('settings:write')).toBe(true);
  });
});

// Values that are no Page id and no Route: not an object, or not a string.
const NON_OBJECTS = [
  { case: 'undefined', value: undefined },
  { case: 'null', value: null },
  { case: 'a number', value: 0 },
  { case: 'a boolean', value: true },
  { case: 'a symbol', value: Symbol('dashcash') },
  { case: 'a function', value: () => 'dashcash' },
];

describe('isPageId', () => {
  it.each(LISTED_PAGE_IDS)('accepts the Page id %s', (pageId) => {
    expect(isPageId(pageId)).toBe(true);
  });

  it.each([
    '',
    'Dashboard',
    'DASHBOARD',
    ' dashboard',
    'dashboard ',
    'home',
    'account',
    'uncategorized',
    'app:info',
    'toString',
    'constructor',
    '__proto__',
    'length',
    '0',
  ])('refuses the string %j', (value) => {
    expect(isPageId(value)).toBe(false);
  });

  it.each([
    ...NON_OBJECTS,
    { case: 'an empty object', value: {} },
    { case: 'an array holding a Page id', value: ['dashboard'] },
    { case: 'a String object', value: new String('dashboard') },
  ])('refuses $case', ({ value }) => {
    expect(isPageId(value)).toBe(false);
  });
});

describe('isRoute', () => {
  it.each(LISTED_PAGE_IDS)(
    'accepts exactly page %s and an empty accountId',
    (page) => {
      expect(isRoute({ page, accountId: '' })).toBe(true);
    },
  );

  it('accepts any string as accountId', () => {
    expect(isRoute({ page: 'accounts', accountId: 'acc-invented-1' })).toBe(
      true,
    );
    expect(isRoute({ accountId: ' ', page: 'dashboard' })).toBe(true);
  });

  it.each([
    {
      case: 'an extra key',
      value: { page: 'import', accountId: '', extra: true },
    },
    {
      case: 'an extra key holding undefined',
      value: { page: 'import', accountId: '', extra: undefined },
    },
    { case: 'no page', value: { accountId: '' } },
    { case: 'no accountId', value: { page: 'import' } },
    { case: 'neither key', value: {} },
    { case: 'a wrong Page id', value: { page: 'home', accountId: '' } },
    {
      case: 'a Page id in other case',
      value: { page: 'Import', accountId: '' },
    },
    { case: 'a page that is no string', value: { page: 2, accountId: '' } },
    {
      case: 'a numeric accountId',
      value: { page: 'accounts', accountId: 1 },
    },
    {
      case: 'a null accountId',
      value: { page: 'accounts', accountId: null },
    },
    {
      case: 'an undefined accountId',
      value: { page: 'accounts', accountId: undefined },
    },
    {
      case: 'a String object as accountId',
      value: { page: 'accounts', accountId: new String('acc-invented-1') },
    },
    { case: 'an array', value: ['import', ''] },
    ...NON_OBJECTS,
    { case: 'a string', value: 'import' },
  ])('refuses $case', ({ value }) => {
    expect(isRoute(value)).toBe(false);
  });
});

// The User settings a settings:write request may carry (design log Q36, A3):
// only route and sidebarCompact, each absent, undefined or passing its guard.
const VALID_ROUTE = { page: 'accounts', accountId: 'acc-invented-4' };

describe('isUserSettings', () => {
  it.each([
    { case: 'both keys absent', value: {} },
    { case: 'a valid route alone', value: { route: VALID_ROUTE } },
    {
      case: 'a route with no account alone',
      value: { route: { page: 'import', accountId: '' } },
    },
    { case: 'sidebarCompact true alone', value: { sidebarCompact: true } },
    { case: 'sidebarCompact false alone', value: { sidebarCompact: false } },
    {
      case: 'both keys valid',
      value: { route: VALID_ROUTE, sidebarCompact: false },
    },
    { case: 'route undefined', value: { route: undefined } },
    { case: 'sidebarCompact undefined', value: { sidebarCompact: undefined } },
    {
      case: 'both keys undefined',
      value: { route: undefined, sidebarCompact: undefined },
    },
    {
      case: 'a valid route and sidebarCompact undefined',
      value: { route: VALID_ROUTE, sidebarCompact: undefined },
    },
    {
      case: 'route undefined and a valid sidebarCompact',
      value: { route: undefined, sidebarCompact: true },
    },
  ])('accepts $case', ({ value }) => {
    expect(isUserSettings(value)).toBe(true);
  });

  it.each([
    {
      case: 'a route with a wrong Page id',
      value: { route: { page: 'home', accountId: '' } },
    },
    {
      case: 'a route with an extra key',
      value: { route: { ...VALID_ROUTE, extra: true } },
    },
    { case: 'a route with no accountId', value: { route: { page: 'import' } } },
    { case: 'a route that is a string', value: { route: 'import' } },
    { case: 'a null route', value: { route: null } },
    { case: 'a route that is an array', value: { route: ['import', ''] } },
    { case: 'sidebarCompact as a string', value: { sidebarCompact: 'true' } },
    { case: 'sidebarCompact as a number', value: { sidebarCompact: 1 } },
    { case: 'a null sidebarCompact', value: { sidebarCompact: null } },
    {
      case: 'sidebarCompact as a Boolean object',
      value: { sidebarCompact: new Boolean(true) },
    },
    {
      case: 'a valid route beside an invalid sidebarCompact',
      value: { route: VALID_ROUTE, sidebarCompact: 0 },
    },
    {
      case: 'a valid sidebarCompact beside an invalid route',
      value: { route: { page: 'home', accountId: '' }, sidebarCompact: true },
    },
  ])('refuses $case', ({ value }) => {
    expect(isUserSettings(value)).toBe(false);
  });

  it.each([
    {
      case: 'an inherited invalid route',
      value: Object.create({ route: 'bad' }) as unknown,
    },
    {
      case: 'an inherited invalid sidebarCompact',
      value: Object.create({ sidebarCompact: 'yes' }) as unknown,
    },
    {
      case: 'a non-enumerable invalid sidebarCompact',
      value: Object.defineProperty({}, 'sidebarCompact', {
        value: 1,
        enumerable: false,
      }),
    },
  ])('refuses $case', ({ value }) => {
    expect(isUserSettings(value)).toBe(false);
  });

  it.each([
    { case: 'an unknown key alone', value: { theme: 'dark' } },
    {
      case: 'an unknown key beside valid settings',
      value: { route: VALID_ROUTE, sidebarCompact: true, theme: 'dark' },
    },
    {
      case: 'an unknown key holding undefined',
      value: { sidebarCompact: true, extra: undefined },
    },
    { case: 'route in other case', value: { Route: VALID_ROUTE } },
    {
      case: 'sidebarCompact in snake case',
      value: { sidebar_compact: true },
    },
    { case: 'a Route itself', value: VALID_ROUTE },
    { case: 'the key toString', value: { toString: true } },
    { case: 'the key constructor', value: { constructor: true } },
    { case: 'the key hasOwnProperty', value: { hasOwnProperty: true } },
    {
      case: 'an own __proto__ key',
      value: JSON.parse('{"__proto__": true}') as unknown,
    },
  ])('refuses $case', ({ value }) => {
    expect(isUserSettings(value)).toBe(false);
  });

  it.each([
    ...NON_OBJECTS,
    { case: 'a string', value: 'settings' },
    { case: 'an empty array', value: [] },
    { case: 'an array holding settings', value: [{ sidebarCompact: true }] },
  ])('refuses $case, which is no object', ({ value }) => {
    expect(isUserSettings(value)).toBe(false);
  });
});

// The guard of each User setting (08 refactor step 05): the key's own guard,
// by the key's name.
describe('USER_SETTING_GUARDS', () => {
  it('holds the guards of route and sidebarCompact, in that order', () => {
    expect(Object.keys(USER_SETTING_GUARDS)).toEqual([
      'route',
      'sidebarCompact',
    ]);
  });

  it('guards route with isRoute', () => {
    expect(USER_SETTING_GUARDS.route).toBe(isRoute);
  });

  it.each([
    ...LISTED_PAGE_IDS.map((page) => ({
      case: `page ${page} and an empty accountId`,
      value: { page, accountId: '' },
    })),
    { case: 'an account', value: VALID_ROUTE },
    { case: 'a blank accountId', value: { accountId: ' ', page: 'dashboard' } },
  ])('the route guard accepts $case', ({ value }) => {
    expect(USER_SETTING_GUARDS.route(value)).toBe(true);
  });

  it.each([
    { case: 'an extra key', value: { ...VALID_ROUTE, extra: true } },
    { case: 'no accountId', value: { page: 'import' } },
    { case: 'neither key', value: {} },
    { case: 'a wrong Page id', value: { page: 'home', accountId: '' } },
    { case: 'a numeric accountId', value: { page: 'accounts', accountId: 1 } },
    { case: 'an array', value: ['import', ''] },
    ...NON_OBJECTS,
    { case: 'a string', value: 'import' },
  ])('the route guard refuses $case', ({ value }) => {
    expect(USER_SETTING_GUARDS.route(value)).toBe(false);
  });

  it.each([
    { case: 'true', value: true },
    { case: 'false', value: false },
  ])('the sidebarCompact guard accepts $case', ({ value }) => {
    expect(USER_SETTING_GUARDS.sidebarCompact(value)).toBe(true);
  });

  it.each([
    { case: 'a string', value: 'true' },
    { case: 'a number', value: 1 },
    { case: 'zero', value: 0 },
    { case: 'null', value: null },
    { case: 'undefined', value: undefined },
    { case: 'a Boolean object', value: new Boolean(true) },
    { case: 'an array', value: [true] },
    { case: 'an object', value: { sidebarCompact: true } },
    { case: 'a symbol', value: Symbol('dashcash') },
    { case: 'a function', value: () => true },
  ])('the sidebarCompact guard refuses $case', ({ value }) => {
    expect(USER_SETTING_GUARDS.sidebarCompact(value)).toBe(false);
  });

  it('is exported by the @dashcash/contract package', () => {
    expect(contractByName.USER_SETTING_GUARDS).toBe(USER_SETTING_GUARDS);
  });
});

describe('isUserSettingKey', () => {
  it.each(['route', 'sidebarCompact'])('accepts the key %s', (key) => {
    expect(isUserSettingKey(key)).toBe(true);
  });

  it.each([
    '',
    'theme',
    'Route',
    'sidebar_compact',
    ' route',
    'route ',
    'sidebarcompact',
    'toString',
    'constructor',
    'hasOwnProperty',
    '__proto__',
    'valueOf',
    'length',
    '0',
  ])('refuses the key %j', (key) => {
    expect(isUserSettingKey(key)).toBe(false);
  });

  it('is exported by the @dashcash/contract package', () => {
    expect(contractByName.isUserSettingKey).toBe(isUserSettingKey);
  });
});

describe('isChannel', () => {
  it.each(CHANNELS)('accepts the listed Channel %s', (channel) => {
    expect(isChannel(channel)).toBe(true);
  });

  it.each([
    '',
    'app:quit',
    'account:list',
    'accounts:list ',
    'APP:INFO',
    'app:info ',
    ' app:info',
    'app',
    'app:',
    'toString',
    'constructor',
    '__proto__',
    'hasOwnProperty',
  ])('refuses the string %j', (value) => {
    expect(isChannel(value)).toBe(false);
  });

  it.each([
    { case: 'undefined', value: undefined },
    { case: 'null', value: null },
    { case: 'a number', value: 0 },
    { case: 'a boolean', value: true },
    { case: 'an empty object', value: {} },
    { case: 'an object keyed by the Channel', value: { 'app:info': true } },
    { case: 'an array holding the Channel', value: ['app:info'] },
    { case: 'a String object', value: new String('app:info') },
    { case: 'a symbol', value: Symbol('app:info') },
    { case: 'a function', value: () => 'app:info' },
  ])('refuses $case', ({ value }) => {
    expect(isChannel(value)).toBe(false);
  });
});

describe('the @dashcash/contract package', () => {
  it('resolves by its package name to this module', () => {
    expect(contractByName.isChannel).toBe(isChannel);
    expect(contractByName.CHANNELS).toBe(CHANNELS);
  });

  it('exports the guards isPageId and isRoute', () => {
    expect(typeof contractByName.isPageId).toBe('function');
    expect(contractByName.isPageId).toBe(isPageId);
    expect(typeof contractByName.isRoute).toBe('function');
    expect(contractByName.isRoute).toBe(isRoute);
  });

  it('exports the guard isUserSettings', () => {
    expect(typeof contractByName.isUserSettings).toBe('function');
    expect(contractByName.isUserSettings).toBe(isUserSettings);
  });

  it('is private and an ES module package', () => {
    const manifest: unknown = JSON.parse(
      readFileSync(new URL('../../package.json', import.meta.url), 'utf8'),
    );

    expect(manifest).toMatchObject({
      name: '@dashcash/contract',
      private: true,
      type: 'module',
    });
  });

  it('names @dashcash/domain as its only dependency (design log A6)', () => {
    const manifest = JSON.parse(
      readFileSync(new URL('../../package.json', import.meta.url), 'utf8'),
    ) as Record<string, unknown>;

    expect(manifest['dependencies']).toEqual({ '@dashcash/domain': '0.0.0' });
  });
});
