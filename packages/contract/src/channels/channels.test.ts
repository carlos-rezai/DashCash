import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as contractByName from '@dashcash/contract';
import {
  CHANNELS,
  PAGE_IDS,
  isChannel,
  isPageId,
  isRoute,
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
  it('lists app:info and settings:read', () => {
    expect(CHANNELS).toEqual(['app:info', 'settings:read']);
  });

  it('types settings:read as no request and the User settings as response', () => {
    expect(USER_SETTINGS_ARE_THE_TWO).toBe(true);
    expect(SETTINGS_READ_IS_TYPED).toBe(true);
    expect(isChannel('settings:read')).toBe(true);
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

describe('isChannel', () => {
  it.each(CHANNELS)('accepts the listed Channel %s', (channel) => {
    expect(isChannel(channel)).toBe(true);
  });

  it.each([
    '',
    'app:quit',
    'accounts:list',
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
});
