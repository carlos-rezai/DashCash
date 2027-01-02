import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as contractByName from '@dashcash/contract';
import type { AccountType } from '@dashcash/domain/accounts/accountTypes/accountTypes';
import type { CategoryColour } from '@dashcash/domain/categories/categoryColours/categoryColours';
import type { CategoryKind } from '@dashcash/domain/categories/categoryKinds/categoryKinds';
import type { ColumnMapping } from '@dashcash/domain/import/columnMapping/columnMapping';
import type { Transaction } from '@dashcash/domain/import/readImportRows/readImportRows';
import type { MonthTotals } from '@dashcash/domain/import/sumMonths/sumMonths';
import type { Cents } from '@dashcash/domain/money/cents/cents';
import type { RuleField } from '@dashcash/domain/rules/ruleFields/ruleFields';
import type { RuleMatch } from '@dashcash/domain/rules/ruleMatches/ruleMatches';
import {
  CHANNELS,
  MAX_IMPORT_BYTES,
  PAGE_IDS,
  isAccountDelete,
  isAccountDraft,
  isAccountUpdate,
  isCategoryDraft,
  isCategoryMerge,
  isCategoryUpdate,
  isChannel,
  isImportCommit,
  isImportDetectionRequest,
  isImportRequest,
  isIsoDay,
  isPageId,
  isRoute,
  isRuleDelete,
  isRuleDraft,
  isRuleUpdate,
  isUserSettingKey,
  isUserSettings,
  USER_SETTING_GUARDS,
  type Account,
  type AccountDraft,
  type Category,
  type CategoryDraft,
  type CategoryMerge,
  type CategoryUpdate,
  type ChannelMap,
  type DuplicateRow,
  type ImportCommit,
  type ImportDetection,
  type ImportDetectionRequest,
  type ImportFile,
  type ImportPreview,
  type ImportRequest,
  type PageId,
  type Route,
  type Rule,
  type RuleDelete,
  type RuleDraft,
  type RuleUpdate,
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
    lastImport: string | null;
  }
> = true;
const ACCOUNTS_LIST_IS_TYPED: Exactly<
  ChannelMap['accounts:list'],
  { request: undefined; response: Account[] }
> = true;

// Typecheck fails when AccountDraft or the accounts:create Channel differ from
// the Contract of 11 (design log Q28): an Account without its id, with Today.
const ACCOUNT_DRAFT_IS_TYPED: Exactly<
  AccountDraft,
  {
    name: string;
    type: AccountType;
    balanceToday: Cents;
    goal: Cents;
    settledFrom: string | null;
    today: string;
  }
> = true;
const ACCOUNTS_CREATE_IS_TYPED: Exactly<
  ChannelMap['accounts:create'],
  { request: AccountDraft; response: undefined }
> = true;

// Typecheck fails when the accounts:update Channel differs from the Contract
// of 11 (design log Q28): an Account draft with the id of the account.
const ACCOUNTS_UPDATE_IS_TYPED: Exactly<
  ChannelMap['accounts:update'],
  { request: AccountDraft & { id: string }; response: undefined }
> = true;

// Typecheck fails when the accounts:delete Channel differs from the Contract
// of 11 (design log Q28): the id of the account alone.
const ACCOUNTS_DELETE_IS_TYPED: Exactly<
  ChannelMap['accounts:delete'],
  { request: { id: string }; response: undefined }
> = true;

// Typecheck fails when Category or the categories:list Channel differ from the
// Contract of 13 (design log Q14): the colour and the kind come from the
// domain.
const CATEGORY_IS_TYPED: Exactly<
  Category,
  {
    id: string;
    name: string;
    colour: CategoryColour;
    kind: CategoryKind;
    builtIn: boolean;
    transactionCount: number;
    ruleCount: number;
  }
> = true;
const CATEGORIES_LIST_IS_TYPED: Exactly<
  ChannelMap['categories:list'],
  { request: undefined; response: Category[] }
> = true;

// Typecheck fails when CategoryDraft or the categories:create Channel differ
// from the Contract of 13 (design log Q14): a name, a colour and a kind.
const CATEGORY_DRAFT_IS_TYPED: Exactly<
  CategoryDraft,
  { name: string; colour: CategoryColour; kind: CategoryKind }
> = true;
const CATEGORIES_CREATE_IS_TYPED: Exactly<
  ChannelMap['categories:create'],
  { request: CategoryDraft; response: undefined }
> = true;

// Typecheck fails when CategoryUpdate or the categories:update Channel differ
// from the Contract of 13 (design log Q14): an id, a name and a colour, never
// a kind.
const CATEGORY_UPDATE_IS_TYPED: Exactly<
  CategoryUpdate,
  { id: string; name: string; colour: CategoryColour }
> = true;
const CATEGORIES_UPDATE_IS_TYPED: Exactly<
  ChannelMap['categories:update'],
  { request: CategoryUpdate; response: undefined }
> = true;

// Typecheck fails when CategoryMerge or the categories:merge Channel differ
// from the Contract of 13 (design log Q14): the id of the category and the id
// of its Replacement category.
const CATEGORY_MERGE_IS_TYPED: Exactly<
  CategoryMerge,
  { id: string; replacementId: string }
> = true;
const CATEGORIES_MERGE_IS_TYPED: Exactly<
  ChannelMap['categories:merge'],
  { request: CategoryMerge; response: undefined }
> = true;

// Typecheck fails when Rule or the rules:list Channel differ from the Contract
// of 16 (design log Q16): the match and the field come from the domain.
const RULE_IS_TYPED: Exactly<
  Rule,
  {
    id: string;
    match: RuleMatch;
    pattern: string;
    field: RuleField;
    categoryId: string;
    builtIn: boolean;
    hits: number;
  }
> = true;
const RULES_LIST_IS_TYPED: Exactly<
  ChannelMap['rules:list'],
  { request: undefined; response: Rule[] }
> = true;

// Typecheck fails when RuleDraft, by its package name too, differs from the
// Contract of 16 (design log Q16): a Rule without its id, builtIn and hits.
const RULE_DRAFT_IS_TYPED: Exactly<
  RuleDraft,
  { match: RuleMatch; pattern: string; field: RuleField; categoryId: string }
> = true;
const RULE_DRAFT_IS_EXPORTED: Exactly<contractByName.RuleDraft, RuleDraft> =
  true;

// Typecheck fails when the rules:create Channel differs from the Contract of 16
// (design log Q16): a RuleDraft as request and no response.
const RULES_CREATE_IS_TYPED: Exactly<
  ChannelMap['rules:create'],
  { request: RuleDraft; response: undefined }
> = true;

// Typecheck fails when RuleUpdate, by its package name too, or the rules:update
// Channel differ from the Contract of 16 (design log Q16): a RuleDraft with the
// id of the rule.
const RULE_UPDATE_IS_TYPED: Exactly<RuleUpdate, RuleDraft & { id: string }> =
  true;
const RULE_UPDATE_IS_EXPORTED: Exactly<contractByName.RuleUpdate, RuleUpdate> =
  true;
const RULES_UPDATE_IS_TYPED: Exactly<
  ChannelMap['rules:update'],
  { request: RuleUpdate; response: undefined }
> = true;

// Typecheck fails when RuleDelete, by its package name too, or the rules:delete
// Channel differ from the Contract of 16 (design log Q16): the id of the rule
// alone.
const RULE_DELETE_IS_TYPED: Exactly<RuleDelete, { id: string }> = true;
const RULE_DELETE_IS_EXPORTED: Exactly<contractByName.RuleDelete, RuleDelete> =
  true;
const RULES_DELETE_IS_TYPED: Exactly<
  ChannelMap['rules:delete'],
  { request: RuleDelete; response: undefined }
> = true;

// Typecheck fails when ColumnMapping, MonthTotals or Transaction, by the package
// name, are not the domain's.
const COLUMN_MAPPING_IS_THE_DOMAINS: Exactly<
  contractByName.ColumnMapping,
  ColumnMapping
> = true;
const MONTH_TOTALS_ARE_THE_DOMAINS: Exactly<
  contractByName.MonthTotals,
  MonthTotals
> = true;
const TRANSACTION_IS_THE_DOMAINS: Exactly<
  contractByName.Transaction,
  Transaction
> = true;

// Typecheck fails when ImportFile, ImportRequest, DuplicateRow or ImportPreview,
// by the package name too, differ from the Contract of 19 (design log Q7, with
// E5, E7, C6 and C18).
const IMPORT_FILE_IS_TYPED: Exactly<
  ImportFile,
  { name: string; content: Uint8Array }
> = true;
const IMPORT_FILE_IS_EXPORTED: Exactly<contractByName.ImportFile, ImportFile> =
  true;
const IMPORT_REQUEST_IS_TYPED: Exactly<
  ImportRequest,
  {
    accountId: string;
    file: ImportFile;
    mapping: ColumnMapping | null;
    keptDuplicates: number[];
    today: string;
  }
> = true;
const IMPORT_REQUEST_IS_EXPORTED: Exactly<
  contractByName.ImportRequest,
  ImportRequest
> = true;
const DUPLICATE_ROW_IS_TYPED: Exactly<
  DuplicateRow,
  Transaction & { place: number }
> = true;
const DUPLICATE_ROW_IS_EXPORTED: Exactly<
  contractByName.DuplicateRow,
  DuplicateRow
> = true;
const IMPORT_PREVIEW_IS_TYPED: Exactly<
  ImportPreview,
  {
    columns: string[];
    firstRow: string[];
    profileName: string | null;
    mapping: ColumnMapping;
    rowCount: number;
    unreadableLines: number[];
    pendingCount: number;
    period: { from: string; to: string } | null;
    newCount: number;
    duplicates: DuplicateRow[];
    skippedCount: number;
    totalSpending: Cents;
    balanceCheck: { day: string; stated: Cents; calculated: Cents } | null;
    months: { current: MonthTotals; previous: MonthTotals };
  }
> = true;
const IMPORT_PREVIEW_IS_EXPORTED: Exactly<
  contractByName.ImportPreview,
  ImportPreview
> = true;

// Typecheck fails when ImportCommit, by the package name too, differs from the
// Contract of 19 (design log Q7, with E7 and C6): an ImportRequest whose mapping
// is never null. The keys are compared too, since Exactly lets an extra optional
// one pass.
const IMPORT_COMMIT_IS_TYPED: Exactly<
  ImportCommit,
  {
    accountId: string;
    file: ImportFile;
    mapping: ColumnMapping;
    keptDuplicates: number[];
    today: string;
  }
> = true;
const IMPORT_COMMIT_HAS_THE_KEYS_OF_A_REQUEST: Exactly<
  keyof ImportCommit,
  keyof ImportRequest
> = true;
const IMPORT_COMMIT_IS_EXPORTED: Exactly<
  contractByName.ImportCommit,
  ImportCommit
> = true;

// Typecheck fails when ImportDetectionRequest or ImportDetection, by the package
// name too, differ from the Contract of the Bank detection (19 refactor plan,
// step 04): a file alone, then the profile's name and its last account, each
// null when there is none.
const IMPORT_DETECTION_REQUEST_IS_TYPED: Exactly<
  ImportDetectionRequest,
  { file: ImportFile }
> = true;
const IMPORT_DETECTION_REQUEST_IS_EXPORTED: Exactly<
  contractByName.ImportDetectionRequest,
  ImportDetectionRequest
> = true;
const IMPORT_DETECTION_IS_TYPED: Exactly<
  ImportDetection,
  { profileName: string | null; accountId: string | null }
> = true;
const IMPORT_DETECTION_IS_EXPORTED: Exactly<
  contractByName.ImportDetection,
  ImportDetection
> = true;

// Typecheck fails when the import:detect Channel differs from the Contract of
// the Bank detection (19 refactor plan, step 06): an ImportDetectionRequest as
// request, and an ImportDetection or null, for content that is no CSV, as
// response.
const IMPORT_DETECT_CHANNEL_IS_TYPED: Exactly<
  ChannelMap['import:detect'],
  { request: ImportDetectionRequest; response: ImportDetection | null }
> = true;

// Typecheck fails when the import:preview Channel differs from the Contract of
// 19 (design log Q7): an ImportRequest as request, and an ImportPreview or null,
// for content that is no CSV, as response.
const IMPORT_PREVIEW_CHANNEL_IS_TYPED: Exactly<
  ChannelMap['import:preview'],
  { request: ImportRequest; response: ImportPreview | null }
> = true;

// Typecheck fails when the import:commit Channel differs from the Contract of
// 19 (design log Q7): an ImportCommit as request and no response.
const IMPORT_COMMIT_CHANNEL_IS_TYPED: Exactly<
  ChannelMap['import:commit'],
  { request: ImportCommit; response: undefined }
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
  it('lists app:info, settings:read, settings:write, accounts:list, accounts:create, accounts:update, accounts:delete, categories:list, categories:create, categories:update, categories:merge, rules:list, rules:create, rules:update, rules:delete, import:detect, import:preview and import:commit', () => {
    expect(CHANNELS).toEqual([
      'app:info',
      'settings:read',
      'settings:write',
      'accounts:list',
      'accounts:create',
      'accounts:update',
      'accounts:delete',
      'categories:list',
      'categories:create',
      'categories:update',
      'categories:merge',
      'rules:list',
      'rules:create',
      'rules:update',
      'rules:delete',
      'import:detect',
      'import:preview',
      'import:commit',
    ]);
  });

  it('types import:commit as the Import commit as request and no response', () => {
    expect(IMPORT_COMMIT_CHANNEL_IS_TYPED).toBe(true);
    expect(isChannel('import:commit')).toBe(true);
  });

  it('types import:detect as the Import detection request as request and the Import detection or null as response', () => {
    expect(IMPORT_DETECT_CHANNEL_IS_TYPED).toBe(true);
    expect(isChannel('import:detect')).toBe(true);
  });

  it('types import:preview as the Import request as request and the Import preview or null as response', () => {
    expect(IMPORT_PREVIEW_CHANNEL_IS_TYPED).toBe(true);
    expect(isChannel('import:preview')).toBe(true);
  });

  it('types rules:delete as the Rule delete as request and no response', () => {
    expect(RULE_DELETE_IS_TYPED).toBe(true);
    expect(RULES_DELETE_IS_TYPED).toBe(true);
    expect(isChannel('rules:delete')).toBe(true);
  });

  it('types rules:update as the Rule update as request and no response', () => {
    expect(RULE_UPDATE_IS_TYPED).toBe(true);
    expect(RULES_UPDATE_IS_TYPED).toBe(true);
    expect(isChannel('rules:update')).toBe(true);
  });

  it('types rules:create as the Rule draft as request and no response', () => {
    expect(RULE_DRAFT_IS_TYPED).toBe(true);
    expect(RULES_CREATE_IS_TYPED).toBe(true);
    expect(isChannel('rules:create')).toBe(true);
  });

  it('types rules:list as no request and the Rules as response', () => {
    expect(RULE_IS_TYPED).toBe(true);
    expect(RULES_LIST_IS_TYPED).toBe(true);
    expect(isChannel('rules:list')).toBe(true);
  });

  it('types categories:merge as the Category merge as request and no response', () => {
    expect(CATEGORY_MERGE_IS_TYPED).toBe(true);
    expect(CATEGORIES_MERGE_IS_TYPED).toBe(true);
    expect(isChannel('categories:merge')).toBe(true);
  });

  it('types categories:update as the Category update as request and no response', () => {
    expect(CATEGORY_UPDATE_IS_TYPED).toBe(true);
    expect(CATEGORIES_UPDATE_IS_TYPED).toBe(true);
    expect(isChannel('categories:update')).toBe(true);
  });

  it('types categories:create as the Category draft as request and no response', () => {
    expect(CATEGORY_DRAFT_IS_TYPED).toBe(true);
    expect(CATEGORIES_CREATE_IS_TYPED).toBe(true);
    expect(isChannel('categories:create')).toBe(true);
  });

  it('types categories:list as no request and the Categories as response', () => {
    expect(CATEGORY_IS_TYPED).toBe(true);
    expect(CATEGORIES_LIST_IS_TYPED).toBe(true);
    expect(isChannel('categories:list')).toBe(true);
  });

  it('types accounts:delete as the id of the account as request and no response', () => {
    expect(ACCOUNTS_DELETE_IS_TYPED).toBe(true);
    expect(isChannel('accounts:delete')).toBe(true);
  });

  it('types accounts:update as the Account draft with an id as request and no response', () => {
    expect(ACCOUNTS_UPDATE_IS_TYPED).toBe(true);
    expect(isChannel('accounts:update')).toBe(true);
  });

  it('types accounts:create as the Account draft as request and no response', () => {
    expect(ACCOUNT_DRAFT_IS_TYPED).toBe(true);
    expect(ACCOUNTS_CREATE_IS_TYPED).toBe(true);
    expect(isChannel('accounts:create')).toBe(true);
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

// A day as `YYYY-MM-DD` (11 design log Q28): exactly that shape, for a day
// the calendar has.
describe('isIsoDay', () => {
  it.each([
    '2026-10-26',
    '2026-01-01',
    '2026-12-31',
    '2026-04-30',
    '2024-02-29',
    '2000-02-29',
  ])('accepts the calendar day %s', (value) => {
    expect(isIsoDay(value)).toBe(true);
  });

  it.each([
    { case: 'the 30th of February', value: '2026-02-30' },
    { case: 'the 29th of February in a common year', value: '2026-02-29' },
    { case: 'the 29th of February in 1900', value: '1900-02-29' },
    { case: 'the 31st of April', value: '2026-04-31' },
    { case: 'a 13th month', value: '2026-13-01' },
    { case: 'month 00', value: '2026-00-10' },
    { case: 'day 00', value: '2026-10-00' },
    { case: 'day 32', value: '2026-01-32' },
    { case: 'month and day without padding', value: '2026-1-5' },
    { case: 'a day without padding', value: '2026-10-5' },
    { case: 'a two-digit year', value: '26-10-26' },
    { case: 'slashes', value: '2026/10/26' },
    { case: 'a time after the day', value: '2026-10-26T00:00' },
    { case: 'a leading space', value: ' 2026-10-26' },
    { case: 'a trailing space', value: '2026-10-26 ' },
    { case: 'a trailing newline', value: '2026-10-26\n' },
    { case: 'the empty string', value: '' },
  ])('refuses $case ($value)', ({ value }) => {
    expect(isIsoDay(value)).toBe(false);
  });

  it.each([
    ...NON_OBJECTS,
    { case: 'a Date', value: new Date(2026, 9, 26) },
    { case: 'a String object', value: new String('2026-10-26') },
    { case: 'an array holding a day', value: ['2026-10-26'] },
  ])('refuses $case, which is no string', ({ value }) => {
    expect(isIsoDay(value)).toBe(false);
  });
});

// An accounts:create request (11 design log Q28, A5): a trimmed name that is
// not empty, one of the five Account types, a Balance today and a Goal that
// are safe integers, a Settlement account only on a credit card, and Today as
// a calendar day.
const VALID_DRAFT = {
  name: 'Invented Giro',
  type: 'income',
  balanceToday: 152_960,
  goal: 5_000,
  settledFrom: null,
  today: '2026-10-26',
};

// Each change that makes a valid draft fail isAccountDraft (11 design log
// Q28, A5).
const DRAFT_FAILURES: { case: string; change: Record<string, unknown> }[] = [
  { case: 'an empty name', change: { name: '' } },
  { case: 'a name of spaces only', change: { name: '   ' } },
  { case: 'a name with a leading space', change: { name: ' Invented Giro' } },
  {
    case: 'a name with a trailing space',
    change: { name: 'Invented Giro ' },
  },
  { case: 'a name with a trailing tab', change: { name: 'Invented Giro\t' } },
  { case: 'a name that is no string', change: { name: 42 } },
  { case: 'a null name', change: { name: null } },
  { case: 'an unknown type', change: { type: 'checking' } },
  { case: 'a type in other case', change: { type: 'Card' } },
  { case: 'an empty type', change: { type: '' } },
  { case: 'a type that is no string', change: { type: 1 } },
  { case: 'a fractional balance', change: { balanceToday: 1.5 } },
  { case: 'a balance of NaN', change: { balanceToday: Number.NaN } },
  {
    case: 'an infinite balance',
    change: { balanceToday: Number.POSITIVE_INFINITY },
  },
  {
    case: 'a balance beyond the safe integers',
    change: { balanceToday: 2 ** 53 },
  },
  { case: 'a balance as a string', change: { balanceToday: '152960' } },
  { case: 'a null balance', change: { balanceToday: null } },
  { case: 'a fractional goal', change: { goal: 0.5 } },
  { case: 'a goal of NaN', change: { goal: Number.NaN } },
  { case: 'a goal beyond the safe integers', change: { goal: -(2 ** 53) } },
  { case: 'a goal as a string', change: { goal: '5000' } },
  {
    case: 'a Settlement account on an income account',
    change: { settledFrom: 'a101' },
  },
  {
    case: 'a Settlement account on a spending account',
    change: { type: 'spending', settledFrom: 'a101' },
  },
  {
    case: 'a Settlement account on a savings account',
    change: { type: 'savings', settledFrom: 'a101' },
  },
  {
    case: 'a Settlement account on a mortgage',
    change: { type: 'mortgage', settledFrom: 'a101' },
  },
  {
    case: 'an empty Settlement account on an income account',
    change: { settledFrom: '' },
  },
  {
    case: 'a numeric Settlement account on a credit card',
    change: { type: 'card', settledFrom: 7 },
  },
  {
    case: 'an undefined Settlement account on a credit card',
    change: { type: 'card', settledFrom: undefined },
  },
  {
    case: 'an undefined Settlement account on an income account',
    change: { settledFrom: undefined },
  },
  { case: 'a today of 30 February', change: { today: '2026-02-30' } },
  { case: 'a today without padding', change: { today: '2026-1-5' } },
  { case: 'an empty today', change: { today: '' } },
  {
    case: 'a today that is a Date',
    change: { today: new Date(2026, 9, 26) },
  },
  { case: 'an undefined today', change: { today: undefined } },
];

describe('isAccountDraft', () => {
  it('accepts a valid draft', () => {
    expect(isAccountDraft(VALID_DRAFT)).toBe(true);
  });

  it.each(['income', 'spending', 'savings', 'card', 'mortgage'])(
    'accepts a draft of the Account type %s with no Settlement account',
    (type) => {
      expect(isAccountDraft({ ...VALID_DRAFT, type })).toBe(true);
    },
  );

  it.each([
    { case: 'a credit card with a Settlement account', settledFrom: 'a101' },
    { case: 'a Settlement account of any text', settledFrom: 'acc-invented' },
  ])('accepts $case', ({ settledFrom }) => {
    expect(isAccountDraft({ ...VALID_DRAFT, type: 'card', settledFrom })).toBe(
      true,
    );
  });

  it.each([
    { case: 'a negative balance', change: { balanceToday: -8_640 } },
    { case: 'a balance of 0', change: { balanceToday: 0 } },
    { case: 'a goal of 0', change: { goal: 0 } },
    { case: 'a negative goal', change: { goal: -100 } },
    {
      case: 'the largest safe balance',
      change: { balanceToday: Number.MAX_SAFE_INTEGER },
    },
    { case: 'a name with inner spaces', change: { name: 'Invented  Giro' } },
  ])('accepts $case', ({ change }) => {
    expect(isAccountDraft({ ...VALID_DRAFT, ...change })).toBe(true);
  });

  it.each(DRAFT_FAILURES)('refuses $case', ({ change }) => {
    expect(isAccountDraft({ ...VALID_DRAFT, ...change })).toBe(false);
  });

  it.each([
    ...NON_OBJECTS,
    { case: 'a string', value: 'Invented Giro' },
    { case: 'an empty object', value: {} },
    { case: 'an array holding a draft', value: [VALID_DRAFT] },
    {
      case: 'an array carrying the draft fields',
      value: Object.assign([], VALID_DRAFT),
    },
  ])('refuses $case, which is no draft', ({ value }) => {
    expect(isAccountDraft(value)).toBe(false);
  });
});

// An accounts:update request (11 design log Q28): an Account draft with an id
// that is a string, naming the account it changes.
const VALID_UPDATE = { ...VALID_DRAFT, id: 'a101' };

describe('isAccountUpdate', () => {
  it('accepts a valid update', () => {
    expect(isAccountUpdate(VALID_UPDATE)).toBe(true);
  });

  it.each([
    { case: 'an id of any text', id: 'acc-invented-4' },
    { case: 'an empty id', id: '' },
  ])('accepts $case', ({ id }) => {
    expect(isAccountUpdate({ ...VALID_UPDATE, id })).toBe(true);
  });

  it('accepts a credit card with a Settlement account', () => {
    expect(
      isAccountUpdate({ ...VALID_UPDATE, type: 'card', settledFrom: 'a102' }),
    ).toBe(true);
  });

  it('refuses a valid draft without an id', () => {
    expect(isAccountUpdate(VALID_DRAFT)).toBe(false);
  });

  it.each([
    { case: 'an undefined id', id: undefined },
    { case: 'a null id', id: null },
    { case: 'a numeric id', id: 101 },
    { case: 'a String object as id', id: new String('a101') },
    { case: 'an array holding an id', id: ['a101'] },
  ])('refuses $case', ({ id }) => {
    expect(isAccountUpdate({ ...VALID_UPDATE, id })).toBe(false);
  });

  it.each(DRAFT_FAILURES)('refuses an update with $case', ({ change }) => {
    expect(isAccountUpdate({ ...VALID_UPDATE, ...change })).toBe(false);
  });

  it.each([
    ...NON_OBJECTS,
    { case: 'a string', value: 'a101' },
    { case: 'an empty object', value: {} },
    { case: 'an object holding only an id', value: { id: 'a101' } },
    { case: 'an array holding an update', value: [VALID_UPDATE] },
    {
      case: 'an array carrying the update fields',
      value: Object.assign([], VALID_UPDATE),
    },
  ])('refuses $case, which is no update', ({ value }) => {
    expect(isAccountUpdate(value)).toBe(false);
  });
});

// An accounts:delete request (11 design log Q28): an object with exactly one
// key, an id that is a string, naming the account to delete.
const VALID_DELETE = { id: 'a101' };

describe('isAccountDelete', () => {
  it('accepts a valid delete', () => {
    expect(isAccountDelete(VALID_DELETE)).toBe(true);
  });

  it.each([
    { case: 'an id of any text', id: 'acc-invented-4' },
    { case: 'an empty id', id: '' },
  ])('accepts $case', ({ id }) => {
    expect(isAccountDelete({ id })).toBe(true);
  });

  it.each([
    { case: 'an empty object', value: {} },
    { case: 'an undefined id', value: { id: undefined } },
    { case: 'a null id', value: { id: null } },
    { case: 'a numeric id', value: { id: 101 } },
    { case: 'a String object as id', value: { id: new String('a101') } },
    { case: 'an array holding an id', value: { id: ['a101'] } },
    {
      case: 'an id it only inherits',
      value: Object.create(VALID_DELETE) as unknown,
    },
    {
      case: 'an id it only inherits beside another own key',
      value: Object.assign(Object.create(VALID_DELETE) as object, {
        name: 'Invented Giro',
      }),
    },
  ])('refuses $case', ({ value }) => {
    expect(isAccountDelete(value)).toBe(false);
  });

  it.each([
    { case: 'a name', value: { ...VALID_DELETE, name: 'Invented Giro' } },
    { case: 'an undefined key', value: { ...VALID_DELETE, today: undefined } },
    { case: 'every field of an update', value: VALID_UPDATE },
  ])('refuses an id with $case beside it', ({ value }) => {
    expect(isAccountDelete(value)).toBe(false);
  });

  it.each([
    ...NON_OBJECTS,
    { case: 'a string', value: 'a101' },
    { case: 'an array holding a delete', value: [VALID_DELETE] },
    {
      case: 'an array carrying the id',
      value: Object.assign([], VALID_DELETE),
    },
  ])('refuses $case, which is no delete', ({ value }) => {
    expect(isAccountDelete(value)).toBe(false);
  });
});

// A categories:create request (13 design log Q14): a trimmed name that is not
// empty, one of the 40 Category colours and one of the three Category kinds.
const VALID_CATEGORY_DRAFT = {
  name: 'Invented Books',
  colour: 21,
  kind: 'variable',
};

// Each change to the name or the colour that makes a valid draft fail
// isCategoryDraft, and a valid update fail isCategoryUpdate.
const CATEGORY_FAILURES: { case: string; change: Record<string, unknown> }[] = [
  { case: 'an empty name', change: { name: '' } },
  { case: 'a name of spaces only', change: { name: '   ' } },
  { case: 'a name with a leading space', change: { name: ' Books' } },
  { case: 'a name with a trailing space', change: { name: 'Books ' } },
  { case: 'a name with a trailing tab', change: { name: 'Books\t' } },
  { case: 'a name that is no string', change: { name: 42 } },
  { case: 'a null name', change: { name: null } },
  { case: 'the colour 0', change: { colour: 0 } },
  { case: 'the colour 41', change: { colour: 41 } },
  { case: 'a fractional colour', change: { colour: 1.5 } },
  { case: 'a colour as a string', change: { colour: '21' } },
  { case: 'a null colour', change: { colour: null } },
];

describe('isCategoryDraft', () => {
  it('accepts a valid draft', () => {
    expect(isCategoryDraft(VALID_CATEGORY_DRAFT)).toBe(true);
  });

  it.each([
    { case: 'the first colour', change: { colour: 1 } },
    { case: 'the last colour', change: { colour: 40 } },
    { case: 'the kind fixed', change: { kind: 'fixed' } },
    { case: 'the kind income', change: { kind: 'income' } },
    { case: 'a name with inner spaces', change: { name: 'Invented  Books' } },
  ])('accepts $case', ({ change }) => {
    expect(isCategoryDraft({ ...VALID_CATEGORY_DRAFT, ...change })).toBe(true);
  });

  it.each([
    ...CATEGORY_FAILURES,
    { case: 'an unknown kind', change: { kind: 'savings' } },
    { case: 'a kind in other case', change: { kind: 'Variable' } },
    { case: 'an empty kind', change: { kind: '' } },
    { case: 'a null kind', change: { kind: null } },
  ])('refuses $case', ({ change }) => {
    expect(isCategoryDraft({ ...VALID_CATEGORY_DRAFT, ...change })).toBe(false);
  });

  it.each([
    { case: 'no name', value: { colour: 21, kind: 'variable' } },
    { case: 'no colour', value: { name: 'Invented Books', kind: 'variable' } },
    { case: 'no kind', value: { name: 'Invented Books', colour: 21 } },
    { case: 'no field at all', value: {} },
  ])('refuses a draft with $case', ({ value }) => {
    expect(isCategoryDraft(value)).toBe(false);
  });

  it.each([
    ...NON_OBJECTS,
    { case: 'a string', value: 'Invented Books' },
    { case: 'an array holding a draft', value: [VALID_CATEGORY_DRAFT] },
    {
      case: 'an array carrying the draft fields',
      value: Object.assign([], VALID_CATEGORY_DRAFT),
    },
  ])('refuses $case, which is no draft', ({ value }) => {
    expect(isCategoryDraft(value)).toBe(false);
  });
});

// A categories:update request (13 design log Q14): the id of the category as a
// string, with a name and a colour that pass the checks of a draft.
const VALID_CATEGORY_UPDATE = {
  id: 'c101',
  name: 'Invented Books',
  colour: 21,
};

describe('isCategoryUpdate', () => {
  it('accepts a valid update', () => {
    expect(isCategoryUpdate(VALID_CATEGORY_UPDATE)).toBe(true);
  });

  it.each([
    { case: 'an id of any text', change: { id: 'cat-invented-4' } },
    { case: 'an empty id', change: { id: '' } },
    { case: 'the first colour', change: { colour: 1 } },
    { case: 'the last colour', change: { colour: 40 } },
    { case: 'a name with inner spaces', change: { name: 'Invented  Books' } },
    { case: 'a kind beside the three fields', change: { kind: 'fixed' } },
  ])('accepts $case', ({ change }) => {
    expect(isCategoryUpdate({ ...VALID_CATEGORY_UPDATE, ...change })).toBe(
      true,
    );
  });

  it.each([
    ...CATEGORY_FAILURES,
    { case: 'an undefined id', change: { id: undefined } },
    { case: 'a null id', change: { id: null } },
    { case: 'a numeric id', change: { id: 101 } },
    { case: 'a String object as id', change: { id: new String('c101') } },
    { case: 'an array holding an id', change: { id: ['c101'] } },
  ])('refuses $case', ({ change }) => {
    expect(isCategoryUpdate({ ...VALID_CATEGORY_UPDATE, ...change })).toBe(
      false,
    );
  });

  it.each([
    { case: 'no id', value: { name: 'Invented Books', colour: 21 } },
    { case: 'no name', value: { id: 'c101', colour: 21 } },
    { case: 'no colour', value: { id: 'c101', name: 'Invented Books' } },
    { case: 'no field at all', value: {} },
  ])('refuses an update with $case', ({ value }) => {
    expect(isCategoryUpdate(value)).toBe(false);
  });

  it.each([
    ...NON_OBJECTS,
    { case: 'a string', value: 'c101' },
    { case: 'an array holding an update', value: [VALID_CATEGORY_UPDATE] },
    {
      case: 'an array carrying the update fields',
      value: Object.assign([], VALID_CATEGORY_UPDATE),
    },
  ])('refuses $case, which is no update', ({ value }) => {
    expect(isCategoryUpdate(value)).toBe(false);
  });
});

// A categories:merge request (13 design log Q14): an object with exactly two
// own keys, the id of the category and the id of its Replacement category,
// both strings and different from each other.
const VALID_CATEGORY_MERGE = { id: 'c101', replacementId: 'cash' };

describe('isCategoryMerge', () => {
  it('accepts two different string ids', () => {
    expect(isCategoryMerge(VALID_CATEGORY_MERGE)).toBe(true);
  });

  it.each([
    { case: 'ids of any text', change: { id: 'cat-invented-4' } },
    { case: 'an empty id', change: { id: '' } },
    { case: 'an empty replacement id', change: { replacementId: '' } },
    { case: 'ids that differ only in case', change: { id: 'CASH' } },
  ])('accepts $case', ({ change }) => {
    expect(isCategoryMerge({ ...VALID_CATEGORY_MERGE, ...change })).toBe(true);
  });

  it.each([
    { case: 'equal ids', change: { id: 'cash' } },
    { case: 'two empty ids', change: { id: '', replacementId: '' } },
    { case: 'an undefined id', change: { id: undefined } },
    { case: 'a null id', change: { id: null } },
    { case: 'a numeric id', change: { id: 101 } },
    { case: 'a String object as id', change: { id: new String('c101') } },
    { case: 'an array holding an id', change: { id: ['c101'] } },
    {
      case: 'an undefined replacement id',
      change: { replacementId: undefined },
    },
    { case: 'a null replacement id', change: { replacementId: null } },
    { case: 'a numeric replacement id', change: { replacementId: 101 } },
    {
      case: 'a String object as replacement id',
      change: { replacementId: new String('cash') },
    },
    {
      case: 'an array holding a replacement id',
      change: { replacementId: ['cash'] },
    },
  ])('refuses $case', ({ change }) => {
    expect(isCategoryMerge({ ...VALID_CATEGORY_MERGE, ...change })).toBe(false);
  });

  it.each([
    { case: 'no id', value: { replacementId: 'cash' } },
    { case: 'no replacement id', value: { id: 'c101' } },
    { case: 'no field at all', value: {} },
    {
      case: 'another key in place of the id',
      value: { name: 'c101', replacementId: 'cash' },
    },
    {
      case: 'another key in place of the replacement id',
      value: { id: 'c101', name: 'cash' },
    },
    {
      case: 'both ids only inherited',
      value: Object.create(VALID_CATEGORY_MERGE) as unknown,
    },
    {
      case: 'both ids only inherited beside two other own keys',
      value: Object.assign(Object.create(VALID_CATEGORY_MERGE) as object, {
        name: 'Invented Books',
        colour: 21,
      }),
    },
    {
      case: 'the id only inherited beside another own key',
      value: Object.assign(Object.create({ id: 'c101' }) as object, {
        name: 'Invented Books',
        replacementId: 'cash',
      }),
    },
    {
      case: 'the replacement id only inherited beside another own key',
      value: Object.assign(Object.create({ replacementId: 'cash' }) as object, {
        id: 'c101',
        name: 'Invented Books',
      }),
    },
  ])('refuses a merge with $case', ({ value }) => {
    expect(isCategoryMerge(value)).toBe(false);
  });

  it.each([
    { case: 'a name', extra: { name: 'Invented Books' } },
    { case: 'an undefined key', extra: { name: undefined } },
  ])('refuses the two ids with $case beside them', ({ extra }) => {
    expect(isCategoryMerge({ ...VALID_CATEGORY_MERGE, ...extra })).toBe(false);
  });

  it.each([
    ...NON_OBJECTS,
    { case: 'a string', value: 'c101' },
    { case: 'an array holding a merge', value: [VALID_CATEGORY_MERGE] },
    {
      case: 'an array carrying the two ids',
      value: Object.assign([], VALID_CATEGORY_MERGE),
    },
  ])('refuses $case, which is no merge', ({ value }) => {
    expect(isCategoryMerge(value)).toBe(false);
  });
});

// A rules:create request (16 design log Q16, I1): one of the two Rule matches,
// a trimmed Pattern that is not empty, one of the four Rule fields and the id
// of a category as a string.
const VALID_RULE_DRAFT = {
  match: 'exact',
  pattern: 'invented',
  field: 'merchant',
  categoryId: 'c101',
};

// Each change to one of the four values that makes a valid draft fail
// isRuleDraft, and a valid update fail isRuleUpdate.
const RULE_FAILURES: { case: string; change: Record<string, unknown> }[] = [
  { case: 'an unknown match', change: { match: 'startsWith' } },
  { case: 'a match in another case', change: { match: 'Exact' } },
  { case: 'a null match', change: { match: null } },
  { case: 'an unknown field', change: { field: 'iban' } },
  {
    case: 'a field label instead of its key',
    change: { field: 'Merchant + purpose' },
  },
  { case: 'a null field', change: { field: null } },
  { case: 'an empty pattern', change: { pattern: '' } },
  { case: 'a pattern of spaces only', change: { pattern: '   ' } },
  { case: 'a pattern with a leading space', change: { pattern: ' invented' } },
  { case: 'a pattern with a trailing space', change: { pattern: 'invented ' } },
  { case: 'a pattern that is no string', change: { pattern: 42 } },
  { case: 'a null pattern', change: { pattern: null } },
  { case: 'a category id that is no string', change: { categoryId: 101 } },
  { case: 'a null category id', change: { categoryId: null } },
];

describe('isRuleDraft', () => {
  it('accepts a valid draft', () => {
    expect(isRuleDraft(VALID_RULE_DRAFT)).toBe(true);
  });

  it.each([
    { case: 'the match contains', change: { match: 'contains' } },
    { case: 'the field merchant', change: { field: 'merchant' } },
    { case: 'the field paypalPurpose', change: { field: 'paypalPurpose' } },
    { case: 'the field klarnaPurpose', change: { field: 'klarnaPurpose' } },
    {
      case: 'the field merchantAndPurpose',
      change: { field: 'merchantAndPurpose' },
    },
    { case: 'a pattern with capitals', change: { pattern: 'INVENTED Books' } },
    {
      case: 'a pattern with inner spaces',
      change: { pattern: 'invented  books' },
    },
  ])('accepts $case', ({ change }) => {
    expect(isRuleDraft({ ...VALID_RULE_DRAFT, ...change })).toBe(true);
  });

  it.each(RULE_FAILURES)('refuses $case', ({ change }) => {
    expect(isRuleDraft({ ...VALID_RULE_DRAFT, ...change })).toBe(false);
  });

  it.each([
    {
      case: 'no match',
      value: { pattern: 'invented', field: 'merchant', categoryId: 'c101' },
    },
    {
      case: 'no pattern',
      value: { match: 'exact', field: 'merchant', categoryId: 'c101' },
    },
    {
      case: 'no field',
      value: { match: 'exact', pattern: 'invented', categoryId: 'c101' },
    },
    {
      case: 'no category id',
      value: { match: 'exact', pattern: 'invented', field: 'merchant' },
    },
    { case: 'none of the four keys', value: {} },
  ])('refuses a draft with $case', ({ value }) => {
    expect(isRuleDraft(value)).toBe(false);
  });

  it.each([
    ...NON_OBJECTS,
    { case: 'a string', value: 'invented' },
    { case: 'an array holding a draft', value: [VALID_RULE_DRAFT] },
    {
      case: 'an array carrying the draft fields',
      value: Object.assign([], VALID_RULE_DRAFT),
    },
  ])('refuses $case, which is no draft', ({ value }) => {
    expect(isRuleDraft(value)).toBe(false);
  });
});

// A rules:update request (16 design log Q16): the id of the rule as a string,
// with four values that pass the checks of a draft.
const VALID_RULE_UPDATE = { id: 'r101', ...VALID_RULE_DRAFT };

describe('isRuleUpdate', () => {
  it('accepts a valid update', () => {
    expect(isRuleUpdate(VALID_RULE_UPDATE)).toBe(true);
  });

  it.each([
    { case: 'an id of any text', change: { id: 'rule-invented-4' } },
    { case: 'an empty id', change: { id: '' } },
    { case: 'the match contains', change: { match: 'contains' } },
    {
      case: 'the field merchantAndPurpose',
      change: { field: 'merchantAndPurpose' },
    },
    { case: 'a pattern with capitals', change: { pattern: 'INVENTED Books' } },
    { case: 'a builtIn beside the five fields', change: { builtIn: true } },
  ])('accepts $case', ({ change }) => {
    expect(isRuleUpdate({ ...VALID_RULE_UPDATE, ...change })).toBe(true);
  });

  it.each([
    ...RULE_FAILURES,
    { case: 'an undefined id', change: { id: undefined } },
    { case: 'a null id', change: { id: null } },
    { case: 'a numeric id', change: { id: 101 } },
    { case: 'a String object as id', change: { id: new String('r101') } },
    { case: 'an array holding an id', change: { id: ['r101'] } },
  ])('refuses $case', ({ change }) => {
    expect(isRuleUpdate({ ...VALID_RULE_UPDATE, ...change })).toBe(false);
  });

  it.each([
    { case: 'no id', value: VALID_RULE_DRAFT },
    {
      case: 'no match',
      value: {
        id: 'r101',
        pattern: 'invented',
        field: 'merchant',
        categoryId: 'c101',
      },
    },
    {
      case: 'no pattern',
      value: {
        id: 'r101',
        match: 'exact',
        field: 'merchant',
        categoryId: 'c101',
      },
    },
    {
      case: 'no field',
      value: {
        id: 'r101',
        match: 'exact',
        pattern: 'invented',
        categoryId: 'c101',
      },
    },
    {
      case: 'no category id',
      value: {
        id: 'r101',
        match: 'exact',
        pattern: 'invented',
        field: 'merchant',
      },
    },
    { case: 'no field at all', value: {} },
  ])('refuses an update with $case', ({ value }) => {
    expect(isRuleUpdate(value)).toBe(false);
  });

  it.each([
    ...NON_OBJECTS,
    { case: 'a string', value: 'r101' },
    { case: 'an array holding an update', value: [VALID_RULE_UPDATE] },
    {
      case: 'an array carrying the update fields',
      value: Object.assign([], VALID_RULE_UPDATE),
    },
  ])('refuses $case, which is no update', ({ value }) => {
    expect(isRuleUpdate(value)).toBe(false);
  });
});

// A rules:delete request (16 design log Q16): an object with exactly one key,
// an id that is a string, naming the rule to delete.
const VALID_RULE_DELETE = { id: 'r101' };

describe('isRuleDelete', () => {
  it('accepts a valid delete', () => {
    expect(isRuleDelete(VALID_RULE_DELETE)).toBe(true);
  });

  it.each([
    { case: 'an id of any text', id: 'rule-invented-4' },
    { case: 'an empty id', id: '' },
  ])('accepts $case', ({ id }) => {
    expect(isRuleDelete({ id })).toBe(true);
  });

  it.each([
    { case: 'an empty object', value: {} },
    { case: 'another key instead of the id', value: { ruleId: 'r101' } },
    { case: 'an undefined id', value: { id: undefined } },
    { case: 'a null id', value: { id: null } },
    { case: 'a numeric id', value: { id: 101 } },
    { case: 'a String object as id', value: { id: new String('r101') } },
    { case: 'an array holding an id', value: { id: ['r101'] } },
    {
      case: 'an id it only inherits',
      value: Object.create(VALID_RULE_DELETE) as unknown,
    },
    {
      case: 'an id it only inherits beside another own key',
      value: Object.assign(Object.create(VALID_RULE_DELETE) as object, {
        pattern: 'invented',
      }),
    },
  ])('refuses $case', ({ value }) => {
    expect(isRuleDelete(value)).toBe(false);
  });

  it.each([
    { case: 'a pattern', value: { ...VALID_RULE_DELETE, pattern: 'invented' } },
    {
      case: 'an undefined key',
      value: { ...VALID_RULE_DELETE, builtIn: undefined },
    },
    { case: 'every field of an update', value: VALID_RULE_UPDATE },
  ])('refuses an id with $case beside it', ({ value }) => {
    expect(isRuleDelete(value)).toBe(false);
  });

  it.each([
    ...NON_OBJECTS,
    { case: 'a string', value: 'r101' },
    { case: 'an array holding a delete', value: [VALID_RULE_DELETE] },
    {
      case: 'an array carrying the id',
      value: Object.assign([], VALID_RULE_DELETE),
    },
  ])('refuses $case, which is no delete', ({ value }) => {
    expect(isRuleDelete(value)).toBe(false);
  });
});

// An import:preview request (19 design log Q7, E7, C16): the id of an account as
// a string, a named file of at most 5 MB as bytes, a Column mapping or null, the
// places of the Kept duplicates and Today as a calendar day.
const VALID_IMPORT_FILE = {
  name: 'invented.csv',
  content: new Uint8Array([68, 97, 121]),
};
const VALID_IMPORT_REQUEST = {
  accountId: 'a101',
  file: VALID_IMPORT_FILE,
  mapping: { date: 0, amount: 4, merchant: 2, purpose: 3, balance: null },
  keptDuplicates: [],
  today: '2026-10-26',
};

// The size limit in bytes, as a number of its own: MAX_IMPORT_BYTES has to equal
// it.
const FIVE_MB = 5_242_880;

const omitKey = (value: object, key: string) =>
  Object.fromEntries(Object.entries(value).filter(([name]) => name !== key));

// What makes a valid import:preview request fail isImportRequest, and a valid
// commit fail isImportCommit: each change to one of the request's values, each
// change to its file, each malformed list of Kept duplicates, and each value
// that is no request at all.
const IMPORT_FAILURES: { case: string; change: Record<string, unknown> }[] = [
  { case: 'an account id that is no string', change: { accountId: 101 } },
  { case: 'a null account id', change: { accountId: null } },
  { case: 'a null file', change: { file: null } },
  { case: 'a text as the file', change: { file: 'invented.csv' } },
  {
    case: 'the bytes alone as the file',
    change: { file: VALID_IMPORT_FILE.content },
  },
  {
    case: 'a mapping without one of its fields',
    change: { mapping: omitKey(VALID_IMPORT_REQUEST.mapping, 'balance') },
  },
  {
    case: 'a mapping with a negative place',
    change: { mapping: { ...VALID_IMPORT_REQUEST.mapping, date: -1 } },
  },
  { case: 'an undefined mapping', change: { mapping: undefined } },
  { case: 'a day that does not exist', change: { today: '2026-02-30' } },
  { case: 'a Date as the day', change: { today: new Date(2026, 9, 26) } },
];
const IMPORT_FILE_FAILURES: {
  case: string;
  change: Record<string, unknown>;
}[] = [
  { case: 'an empty name', change: { name: '' } },
  { case: 'a name that is no string', change: { name: 42 } },
  { case: 'a null name', change: { name: null } },
  {
    case: 'an array of numbers as bytes',
    change: { content: [68, 97, 121] },
  },
  { case: 'a text as bytes', change: { content: 'Day' } },
  {
    case: 'an ArrayBuffer as bytes',
    change: { content: new ArrayBuffer(3) },
  },
  {
    case: 'one byte more than 5 MB',
    change: { content: new Uint8Array(FIVE_MB + 1) },
  },
];
const KEPT_DUPLICATES_FAILURES: { case: string; keptDuplicates: unknown }[] = [
  { case: 'null', keptDuplicates: null },
  { case: 'a single place', keptDuplicates: 3 },
  { case: 'a Set of places', keptDuplicates: new Set([0, 3]) },
  { case: 'a negative place', keptDuplicates: [0, -1] },
  { case: 'a fraction', keptDuplicates: [0, 1.5] },
  { case: 'an infinite place', keptDuplicates: [0, Infinity] },
  { case: 'a text as a place', keptDuplicates: [0, '3'] },
  { case: 'the same place twice', keptDuplicates: [3, 5, 3] },
];
const NON_REQUESTS: { case: string; value: unknown }[] = [
  ...NON_OBJECTS,
  { case: 'a string', value: 'invented.csv' },
  { case: 'an array holding a request', value: [VALID_IMPORT_REQUEST] },
  {
    case: 'an array carrying the request fields',
    value: Object.assign([], VALID_IMPORT_REQUEST),
  },
];

describe('MAX_IMPORT_BYTES', () => {
  it('is 5 MB, with 1.024 bytes in a KB', () => {
    expect(MAX_IMPORT_BYTES).toBe(FIVE_MB);
  });
});

describe('isImportRequest', () => {
  it('accepts a valid request with a mapping', () => {
    expect(isImportRequest(VALID_IMPORT_REQUEST)).toBe(true);
  });

  it.each([
    { case: 'null as the mapping', change: { mapping: null } },
    { case: 'an account id of any text', change: { accountId: '' } },
    {
      case: 'two Kept duplicates, 0 among them',
      change: { keptDuplicates: [0, 3] },
    },
    {
      case: 'Kept duplicates in any order',
      change: { keptDuplicates: [7, 3] },
    },
  ])('accepts $case', ({ change }) => {
    expect(isImportRequest({ ...VALID_IMPORT_REQUEST, ...change })).toBe(true);
  });

  it.each([
    { case: 'no bytes', change: { content: new Uint8Array(0) } },
    { case: 'exactly 5 MB', change: { content: new Uint8Array(FIVE_MB) } },
    { case: 'outer spaces in its name', change: { name: ' invented.csv ' } },
  ])('accepts a file with $case', ({ change }) => {
    const file = { ...VALID_IMPORT_FILE, ...change };

    expect(isImportRequest({ ...VALID_IMPORT_REQUEST, file })).toBe(true);
  });

  it.each(IMPORT_FAILURES)('refuses $case', ({ change }) => {
    expect(isImportRequest({ ...VALID_IMPORT_REQUEST, ...change })).toBe(false);
  });

  it.each(IMPORT_FILE_FAILURES)('refuses a file with $case', ({ change }) => {
    const file = { ...VALID_IMPORT_FILE, ...change };

    expect(isImportRequest({ ...VALID_IMPORT_REQUEST, file })).toBe(false);
  });

  it.each(['name', 'content'])('refuses a file without its %s', (key) => {
    const file = omitKey(VALID_IMPORT_FILE, key);

    expect(isImportRequest({ ...VALID_IMPORT_REQUEST, file })).toBe(false);
  });

  it.each(KEPT_DUPLICATES_FAILURES)(
    'refuses $case as the Kept duplicates',
    ({ keptDuplicates }) => {
      expect(isImportRequest({ ...VALID_IMPORT_REQUEST, keptDuplicates })).toBe(
        false,
      );
    },
  );

  it.each(Object.keys(VALID_IMPORT_REQUEST))(
    'refuses a request without %s',
    (key) => {
      expect(isImportRequest(omitKey(VALID_IMPORT_REQUEST, key))).toBe(false);
    },
  );

  it.each(NON_REQUESTS)('refuses $case, which is no request', ({ value }) => {
    expect(isImportRequest(value)).toBe(false);
  });
});

// A commit (19 design log Q7, Q8, C6): an import:preview request whose mapping
// is a Column mapping, never null.
describe('isImportCommit', () => {
  it('accepts a valid commit', () => {
    expect(isImportCommit(VALID_IMPORT_REQUEST)).toBe(true);
  });

  it('accepts a commit with two Kept duplicates, 0 among them', () => {
    expect(
      isImportCommit({ ...VALID_IMPORT_REQUEST, keptDuplicates: [0, 3] }),
    ).toBe(true);
  });

  it('refuses null as the mapping', () => {
    expect(isImportCommit({ ...VALID_IMPORT_REQUEST, mapping: null })).toBe(
      false,
    );
  });

  it.each(IMPORT_FAILURES)('refuses $case', ({ change }) => {
    expect(isImportCommit({ ...VALID_IMPORT_REQUEST, ...change })).toBe(false);
  });

  it.each(IMPORT_FILE_FAILURES)('refuses a file with $case', ({ change }) => {
    const file = { ...VALID_IMPORT_FILE, ...change };

    expect(isImportCommit({ ...VALID_IMPORT_REQUEST, file })).toBe(false);
  });

  it.each(['name', 'content'])('refuses a file without its %s', (key) => {
    const file = omitKey(VALID_IMPORT_FILE, key);

    expect(isImportCommit({ ...VALID_IMPORT_REQUEST, file })).toBe(false);
  });

  it.each(KEPT_DUPLICATES_FAILURES)(
    'refuses $case as the Kept duplicates',
    ({ keptDuplicates }) => {
      expect(isImportCommit({ ...VALID_IMPORT_REQUEST, keptDuplicates })).toBe(
        false,
      );
    },
  );

  it.each(Object.keys(VALID_IMPORT_REQUEST))(
    'refuses a commit without %s',
    (key) => {
      expect(isImportCommit(omitKey(VALID_IMPORT_REQUEST, key))).toBe(false);
    },
  );

  it.each(NON_REQUESTS)('refuses $case, which is no commit', ({ value }) => {
    expect(isImportCommit(value)).toBe(false);
  });
});

// A Bank detection request (19 refactor plan, step 04): the file alone, checked
// like that of an import:preview request.
const VALID_DETECTION_REQUEST = { file: VALID_IMPORT_FILE };

describe('isImportDetectionRequest', () => {
  it('accepts a request with a file alone', () => {
    expect(isImportDetectionRequest(VALID_DETECTION_REQUEST)).toBe(true);
  });

  it.each([
    { case: 'no bytes', change: { content: new Uint8Array(0) } },
    { case: 'exactly 5 MB', change: { content: new Uint8Array(FIVE_MB) } },
    { case: 'outer spaces in its name', change: { name: ' invented.csv ' } },
  ])('accepts a file with $case', ({ change }) => {
    const file = { ...VALID_IMPORT_FILE, ...change };

    expect(isImportDetectionRequest({ file })).toBe(true);
  });

  it.each([
    { case: 'a null file', file: null },
    { case: 'an undefined file', file: undefined },
    { case: 'a text as the file', file: 'invented.csv' },
    { case: 'the bytes alone as the file', file: VALID_IMPORT_FILE.content },
  ])('refuses $case', ({ file }) => {
    expect(isImportDetectionRequest({ file })).toBe(false);
  });

  it.each(IMPORT_FILE_FAILURES)('refuses a file with $case', ({ change }) => {
    const file = { ...VALID_IMPORT_FILE, ...change };

    expect(isImportDetectionRequest({ file })).toBe(false);
  });

  it.each(['name', 'content'])('refuses a file without its %s', (key) => {
    const file = omitKey(VALID_IMPORT_FILE, key);

    expect(isImportDetectionRequest({ file })).toBe(false);
  });

  it('refuses a request without file', () => {
    expect(isImportDetectionRequest({})).toBe(false);
  });

  it.each([
    ...NON_OBJECTS,
    { case: 'a string', value: 'invented.csv' },
    { case: 'an array holding a request', value: [VALID_DETECTION_REQUEST] },
    {
      case: 'an array carrying the request field',
      value: Object.assign([], VALID_DETECTION_REQUEST),
    },
  ])('refuses $case, which is no request', ({ value }) => {
    expect(isImportDetectionRequest(value)).toBe(false);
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

  it('exports the guards isIsoDay and isAccountDraft', () => {
    expect(typeof contractByName.isIsoDay).toBe('function');
    expect(contractByName.isIsoDay).toBe(isIsoDay);
    expect(typeof contractByName.isAccountDraft).toBe('function');
    expect(contractByName.isAccountDraft).toBe(isAccountDraft);
  });

  it('exports the guard isAccountUpdate', () => {
    expect(typeof contractByName.isAccountUpdate).toBe('function');
    expect(contractByName.isAccountUpdate).toBe(isAccountUpdate);
  });

  it('exports the guard isAccountDelete', () => {
    expect(typeof contractByName.isAccountDelete).toBe('function');
    expect(contractByName.isAccountDelete).toBe(isAccountDelete);
  });

  it('exports the guard isCategoryDraft', () => {
    expect(typeof contractByName.isCategoryDraft).toBe('function');
    expect(contractByName.isCategoryDraft).toBe(isCategoryDraft);
  });

  it('exports the guard isCategoryUpdate', () => {
    expect(typeof contractByName.isCategoryUpdate).toBe('function');
    expect(contractByName.isCategoryUpdate).toBe(isCategoryUpdate);
  });

  it('exports the guard isCategoryMerge', () => {
    expect(typeof contractByName.isCategoryMerge).toBe('function');
    expect(contractByName.isCategoryMerge).toBe(isCategoryMerge);
  });

  it('exports the type RuleDraft and the guard isRuleDraft', () => {
    expect(RULE_DRAFT_IS_TYPED).toBe(true);
    expect(RULE_DRAFT_IS_EXPORTED).toBe(true);
    expect(typeof contractByName.isRuleDraft).toBe('function');
    expect(contractByName.isRuleDraft).toBe(isRuleDraft);
  });

  it('exports the type RuleUpdate and the guard isRuleUpdate', () => {
    expect(RULE_UPDATE_IS_EXPORTED).toBe(true);
    expect(typeof contractByName.isRuleUpdate).toBe('function');
    expect(contractByName.isRuleUpdate).toBe(isRuleUpdate);
  });

  it('exports the type RuleDelete and the guard isRuleDelete', () => {
    expect(RULE_DELETE_IS_EXPORTED).toBe(true);
    expect(typeof contractByName.isRuleDelete).toBe('function');
    expect(contractByName.isRuleDelete).toBe(isRuleDelete);
  });

  it('exports the types of an Import preview, the guard isImportRequest and its size limit', () => {
    expect(COLUMN_MAPPING_IS_THE_DOMAINS).toBe(true);
    expect(MONTH_TOTALS_ARE_THE_DOMAINS).toBe(true);
    expect(TRANSACTION_IS_THE_DOMAINS).toBe(true);
    expect(IMPORT_FILE_IS_TYPED).toBe(true);
    expect(IMPORT_FILE_IS_EXPORTED).toBe(true);
    expect(IMPORT_REQUEST_IS_TYPED).toBe(true);
    expect(IMPORT_REQUEST_IS_EXPORTED).toBe(true);
    expect(DUPLICATE_ROW_IS_TYPED).toBe(true);
    expect(DUPLICATE_ROW_IS_EXPORTED).toBe(true);
    expect(IMPORT_PREVIEW_IS_TYPED).toBe(true);
    expect(IMPORT_PREVIEW_IS_EXPORTED).toBe(true);
    expect(typeof contractByName.isImportRequest).toBe('function');
    expect(contractByName.isImportRequest).toBe(isImportRequest);
    expect(typeof contractByName.MAX_IMPORT_BYTES).toBe('number');
    expect(contractByName.MAX_IMPORT_BYTES).toBe(MAX_IMPORT_BYTES);
  });

  it('exports the type ImportCommit and the guard isImportCommit', () => {
    expect(IMPORT_COMMIT_IS_TYPED).toBe(true);
    expect(IMPORT_COMMIT_HAS_THE_KEYS_OF_A_REQUEST).toBe(true);
    expect(IMPORT_COMMIT_IS_EXPORTED).toBe(true);
    expect(typeof contractByName.isImportCommit).toBe('function');
    expect(contractByName.isImportCommit).toBe(isImportCommit);
  });

  it('exports the types of a Bank detection and the guard isImportDetectionRequest', () => {
    expect(IMPORT_DETECTION_REQUEST_IS_TYPED).toBe(true);
    expect(IMPORT_DETECTION_REQUEST_IS_EXPORTED).toBe(true);
    expect(IMPORT_DETECTION_IS_TYPED).toBe(true);
    expect(IMPORT_DETECTION_IS_EXPORTED).toBe(true);
    expect(typeof contractByName.isImportDetectionRequest).toBe('function');
    expect(contractByName.isImportDetectionRequest).toBe(
      isImportDetectionRequest,
    );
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
