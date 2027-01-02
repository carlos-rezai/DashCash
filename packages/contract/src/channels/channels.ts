// The Contract: every Channel the page may send on, with its request and
// response. It imports only from the domain, for its types and for the guards
// isAccountType, isCategoryColour, isCategoryKind, isCents, isColumnMapping,
// isRuleField and isRuleMatch.

import {
  isAccountType,
  type AccountType,
} from '@dashcash/domain/accounts/accountTypes/accountTypes';
import {
  isCategoryColour,
  type CategoryColour,
} from '@dashcash/domain/categories/categoryColours/categoryColours';
import {
  isCategoryKind,
  type CategoryKind,
} from '@dashcash/domain/categories/categoryKinds/categoryKinds';
import {
  isColumnMapping,
  type ColumnMapping,
} from '@dashcash/domain/import/columnMapping/columnMapping';
import type { Transaction } from '@dashcash/domain/import/readImportRows/readImportRows';
import type { MonthTotals } from '@dashcash/domain/import/sumMonths/sumMonths';
import { isCents, type Cents } from '@dashcash/domain/money/cents/cents';
import {
  isRuleField,
  type RuleField,
} from '@dashcash/domain/rules/ruleFields/ruleFields';
import {
  isRuleMatch,
  type RuleMatch,
} from '@dashcash/domain/rules/ruleMatches/ruleMatches';

export type { ColumnMapping, MonthTotals, Transaction };

export type AppInfo = { version: string };

// An account as the page reads it: its Balance today, its Goal, its
// Settlement account's id, null when it has none, and its Last import, the day
// as `YYYY-MM-DD` of its newest Import, null without one.
export type Account = {
  id: string;
  name: string;
  type: AccountType;
  balanceToday: Cents;
  goal: Cents;
  settledFrom: string | null;
  lastImport: string | null;
};

// An account the page asks to create: an Account without its id, with Today
// as the day its Balance today is anchored.
export type AccountDraft = {
  name: string;
  type: AccountType;
  balanceToday: Cents;
  goal: Cents;
  settledFrom: string | null;
  today: string;
};

// An account the page asks to change: an Account draft with the id of the
// account.
export type AccountUpdate = AccountDraft & { id: string };

// An account the page asks to delete: the id of the account alone.
export type AccountDelete = { id: string };

// A Category as the page reads it, with how many Transactions and Rules use it.
export type Category = {
  id: string;
  name: string;
  colour: CategoryColour;
  kind: CategoryKind;
  builtIn: boolean;
  transactionCount: number;
  ruleCount: number;
};

// A Category the page asks to create: what the page chooses of a Category.
export type CategoryDraft = {
  name: string;
  colour: CategoryColour;
  kind: CategoryKind;
};

// A Category the page asks to change: the id of the category with its new name
// and colour. The kind stays.
export type CategoryUpdate = {
  id: string;
  name: string;
  colour: CategoryColour;
};

// A Category merge the page asks for: the id of the category that goes and the
// id of its Replacement category.
export type CategoryMerge = { id: string; replacementId: string };

// A Rule as the page reads it, with its Hits.
export type Rule = {
  id: string;
  match: RuleMatch;
  pattern: string;
  field: RuleField;
  categoryId: string;
  builtIn: boolean;
  hits: number;
};

// A Rule the page asks to create: what the page chooses of a Rule.
export type RuleDraft = {
  match: RuleMatch;
  pattern: string;
  field: RuleField;
  categoryId: string;
};

// A Rule the page asks to change: a Rule draft with the id of the rule.
export type RuleUpdate = RuleDraft & { id: string };

// A rule the page asks to delete: the id of the rule alone.
export type RuleDelete = { id: string };

// A file the page asks to import: its name and its bytes.
export type ImportFile = { name: string; content: Uint8Array };

// A Bank detection the page asks for, before an account is known: the file
// alone.
export type ImportDetectionRequest = { file: ImportFile };

// A Bank detection as the page reads it: the name of the file's Bank profile
// and the account of that profile's last Import, each null when there is none.
export type ImportDetection = {
  profileName: string | null;
  accountId: string | null;
};

// An Import preview the page asks for: the account, the file, the Column
// mapping (null: the profile's, or a guess), the places of the Duplicates to
// import anyway and Today.
export type ImportRequest = {
  accountId: string;
  file: ImportFile;
  mapping: ColumnMapping | null;
  keptDuplicates: number[];
  today: string;
};

// An Import the page asks to store: an Import preview request whose Column
// mapping is never null.
export type ImportCommit = ImportRequest & { mapping: ColumnMapping };

// A suspected Duplicate as the page reads it, with its place in the file.
export type DuplicateRow = Transaction & { place: number };

// An Import preview as the page reads it. newCount and every figure count the
// Kept duplicates as new.
export type ImportPreview = {
  // The Header row, and the first row below it.
  columns: string[];
  firstRow: string[];
  // null: a new bank format.
  profileName: string | null;
  // The Column mapping used for this preview.
  mapping: ColumnMapping;
  rowCount: number;
  // The line in the file of each Unreadable row, ascending.
  unreadableLines: number[];
  // Pending rows, left out.
  pendingCount: number;
  period: { from: string; to: string } | null;
  newCount: number;
  // Every suspected Duplicate, kept or not, in file order.
  duplicates: DuplicateRow[];
  // The Duplicates not kept.
  skippedCount: number;
  // Of the new rows.
  totalSpending: Cents;
  balanceCheck: { day: string; stated: Cents; calculated: Cents } | null;
  months: { current: MonthTotals; previous: MonthTotals };
};

export type ChannelMap = {
  'app:info': { request: undefined; response: AppInfo };
  'settings:read': { request: undefined; response: UserSettings };
  'settings:write': { request: UserSettings; response: undefined };
  'accounts:list': { request: undefined; response: Account[] };
  'accounts:create': { request: AccountDraft; response: undefined };
  'accounts:update': { request: AccountUpdate; response: undefined };
  'accounts:delete': { request: AccountDelete; response: undefined };
  'categories:list': { request: undefined; response: Category[] };
  'categories:create': { request: CategoryDraft; response: undefined };
  'categories:update': { request: CategoryUpdate; response: undefined };
  'categories:merge': { request: CategoryMerge; response: undefined };
  'rules:list': { request: undefined; response: Rule[] };
  'rules:create': { request: RuleDraft; response: undefined };
  'rules:update': { request: RuleUpdate; response: undefined };
  'rules:delete': { request: RuleDelete; response: undefined };
  // null: the file's content is no CSV.
  'import:detect': {
    request: ImportDetectionRequest;
    response: ImportDetection | null;
  };
  // null: the file's content is no CSV.
  'import:preview': { request: ImportRequest; response: ImportPreview | null };
  'import:commit': { request: ImportCommit; response: undefined };
};

export type Channel = keyof ChannelMap;

// The runtime list of the Channels; a missing one fails the type check.
const CHANNEL_SET = {
  'app:info': true,
  'settings:read': true,
  'settings:write': true,
  'accounts:list': true,
  'accounts:create': true,
  'accounts:update': true,
  'accounts:delete': true,
  'categories:list': true,
  'categories:create': true,
  'categories:update': true,
  'categories:merge': true,
  'rules:list': true,
  'rules:create': true,
  'rules:update': true,
  'rules:delete': true,
  'import:detect': true,
  'import:preview': true,
  'import:commit': true,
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

// A day as `YYYY-MM-DD`: exactly that shape, for a day the calendar has.
export function isIsoDay(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

// An accounts:create request: a name that is not empty and equals its trim, one
// of the five Account types, a Balance today and a Goal that are safe integers,
// a Settlement account (a string) only on a credit card and otherwise null, and
// Today as a calendar day.
export function isAccountDraft(value: unknown): value is AccountDraft {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const draft = value as Record<string, unknown>;
  const { name, type, balanceToday, goal, settledFrom, today } = draft;
  return (
    typeof name === 'string' &&
    name !== '' &&
    name === name.trim() &&
    isAccountType(type) &&
    isCents(balanceToday) &&
    isCents(goal) &&
    (settledFrom === null ||
      (type === 'card' && typeof settledFrom === 'string')) &&
    isIsoDay(today)
  );
}

// An accounts:update request: an Account draft that also has an id (a string).
export function isAccountUpdate(value: unknown): value is AccountUpdate {
  return (
    isAccountDraft(value) &&
    'id' in value &&
    typeof (value as { id: unknown }).id === 'string'
  );
}

// An accounts:delete request: an object with exactly one own key, an id that
// is a string.
export function isAccountDelete(value: unknown): value is AccountDelete {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const keys = Object.keys(value);
  return (
    keys.length === 1 &&
    keys[0] === 'id' &&
    typeof (value as { id: unknown }).id === 'string'
  );
}

// What a Category draft and a Category update share: an object with a name that
// is not empty and equals its trim, and one of the 40 Category colours.
function hasCategoryNameAndColour(value: unknown): value is Record<
  string,
  unknown
> & {
  name: string;
  colour: CategoryColour;
} {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const { name, colour } = value as Record<string, unknown>;
  return (
    typeof name === 'string' &&
    name !== '' &&
    name === name.trim() &&
    isCategoryColour(colour)
  );
}

// A categories:create request: a name, a colour and one of the three Category
// kinds.
export function isCategoryDraft(value: unknown): value is CategoryDraft {
  return hasCategoryNameAndColour(value) && isCategoryKind(value['kind']);
}

// A categories:update request: a name, a colour and an id (a string).
export function isCategoryUpdate(value: unknown): value is CategoryUpdate {
  return hasCategoryNameAndColour(value) && typeof value['id'] === 'string';
}

// A categories:merge request: an object with exactly two own keys, id and
// replacementId, both strings and different from each other.
export function isCategoryMerge(value: unknown): value is CategoryMerge {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const keys = Object.keys(value);
  if (
    keys.length !== 2 ||
    !keys.includes('id') ||
    !keys.includes('replacementId')
  ) {
    return false;
  }
  const { id, replacementId } = value as Record<string, unknown>;
  return (
    typeof id === 'string' &&
    typeof replacementId === 'string' &&
    id !== replacementId
  );
}

// The request that creates a Rule: an object with one of the Rule matches, a
// Pattern that is not empty and equals its trim, one of the Rule fields and a
// category id (a string).
export function isRuleDraft(value: unknown): value is RuleDraft {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const { match, pattern, field, categoryId } = value as Record<
    string,
    unknown
  >;
  return (
    isRuleMatch(match) &&
    typeof pattern === 'string' &&
    pattern !== '' &&
    pattern === pattern.trim() &&
    isRuleField(field) &&
    typeof categoryId === 'string'
  );
}

// A rules:update request: a Rule draft that also has an id (a string).
export function isRuleUpdate(value: unknown): value is RuleUpdate {
  return isRuleDraft(value) && 'id' in value && typeof value.id === 'string';
}

// A rules:delete request: an object with exactly one own key, an id that is a
// string.
export function isRuleDelete(value: unknown): value is RuleDelete {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const keys = Object.keys(value);
  return (
    keys.length === 1 &&
    keys[0] === 'id' &&
    typeof (value as { id: unknown }).id === 'string'
  );
}

// The size limit of an imported file: 5 MB, with 1.024 bytes in a KB.
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

// An object with a name that is not empty and, as its content, at most
// MAX_IMPORT_BYTES bytes.
function isImportFile(value: unknown): value is ImportFile {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { name, content } = value as Record<string, unknown>;
  return (
    typeof name === 'string' &&
    name !== '' &&
    content instanceof Uint8Array &&
    content.byteLength <= MAX_IMPORT_BYTES
  );
}

// Places of rows: whole numbers from 0, none twice.
function isPlaces(value: unknown): value is number[] {
  if (!Array.isArray(value)) {
    return false;
  }
  // Unlike the array, a Set of it holds a hole as undefined, which is no place.
  const places = new Set<unknown>(value);
  return (
    places.size === value.length &&
    [...places].every((place) => Number.isInteger(place) && Number(place) >= 0)
  );
}

// A Bank detection request: an object with a file, checked as the file of an
// import preview request is.
export function isImportDetectionRequest(
  value: unknown,
): value is ImportDetectionRequest {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  return isImportFile((value as Record<string, unknown>)['file']);
}

// An import preview request: an account id (a string), a file, a Column mapping
// or null, the places of the Kept duplicates and Today as a calendar day.
export function isImportRequest(value: unknown): value is ImportRequest {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const { accountId, file, mapping, keptDuplicates, today } = value as Record<
    string,
    unknown
  >;
  return (
    typeof accountId === 'string' &&
    isImportFile(file) &&
    (mapping === null || isColumnMapping(mapping)) &&
    isPlaces(keptDuplicates) &&
    isIsoDay(today)
  );
}

// A commit: an import preview request with a Column mapping.
export function isImportCommit(value: unknown): value is ImportCommit {
  return isImportRequest(value) && value.mapping !== null;
}

// What the Preload exposes to the page as `window.dashcash`.
export type DashCashBridge = {
  invoke<C extends Channel>(
    channel: C,
    request: ChannelMap[C]['request'],
  ): Promise<ChannelMap[C]['response']>;
};
