import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';
import { toCents } from '@dashcash/domain/money/cents/cents';
import { storeAccount } from '../db/test-support/accountRows/accountRows.ts';
import {
  CASH_ROW,
  readCategoryRows,
  storeCategory,
} from '../db/test-support/categoryRows/categoryRows.ts';
import {
  BANK_PROFILE_ROW,
  readStoredBankProfiles,
  readStoredImports,
  readStoredTransactions,
  storeBankProfile,
  storeLastAccount,
  storeTransaction,
} from '../db/test-support/importRows/importRows.ts';
import {
  readRuleRows,
  storeRule,
} from '../db/test-support/ruleRows/ruleRows.ts';
import {
  watchConnections,
  type ConnectionWatch,
} from '../db/test-support/watchConnections/watchConnections.ts';
import {
  createFakeElectron,
  type FakeElectronOptions,
  type StartupCall,
} from '../test-support/fakeElectron/fakeElectron.ts';
import { startApp } from './startApp.ts';

const APP_PATH = join('/invented', 'dashcash-app');
const DEV_URL = 'http://localhost:5173';

// The build's page, served through the App protocol (design log Q16).
const APP_INDEX_URL = 'app://dashcash/index.html';

// The App build's preload: one CommonJS file (A2).
const PRELOAD_PATH = join(APP_PATH, 'out', 'preload', 'preload.cjs');

// The title of the Startup error (Q34, A5).
const STARTUP_ERROR_TITLE = "DashCash couldn't start";

// A temporary folder holding every Data folder the tests create, so no test
// touches a real `userData`.
let dataRoot = '';
let folderCount = 0;

beforeAll(() => {
  dataRoot = mkdtempSync(join(tmpdir(), 'dashcash-data-folder-'));
});

afterAll(() => {
  rmSync(dataRoot, { recursive: true, force: true });
});

// Every SQLite connection a test's app uses is watched, and closed after the
// test, so no Database stays open in the temporary folder.
let watch: ConnectionWatch;

beforeEach(() => {
  watch = watchConnections();
});

afterEach(() => {
  watch.stop();
  for (const db of watch.connections()) {
    if (db.isOpen) {
      db.close();
    }
  }
});

// Whether each SQLite connection used since the test began is still open.
function openStates(): boolean[] {
  return watch.connections().map((db) => db.isOpen);
}

// The app's own connection to the Database it opened.
function openedDatabase() {
  const [database] = watch.connections();
  if (database === undefined) {
    throw new Error('startApp opened no Database');
  }
  return database;
}

// The stored categories but Cash, read through the app's own connection.
function storedCategories(): Record<string, unknown>[] {
  return readCategoryRows(openedDatabase()).filter(({ id }) => id !== 'cash');
}

// A path in the temporary folder that nothing has used yet.
function freshPath(name: string): string {
  folderCount += 1;
  return join(dataRoot, `${name}-${String(folderCount)}`);
}

function isFolder(path: string): boolean {
  return existsSync(path) && statSync(path).isDirectory();
}

// The message Node gives when creating `folder` fails.
function readCreateFailure(folder: string): string {
  try {
    mkdirSync(folder, { recursive: true });
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  throw new Error(`Creating ${folder} was expected to fail`);
}

function start(
  options: FakeElectronOptions = {},
  env: Record<string, string | undefined> = {},
) {
  const fake = createFakeElectron({
    appPath: APP_PATH,
    userData: freshPath('user-data'),
    ...options,
  });
  startApp(fake.electron, env);
  return fake;
}

describe('startApp', () => {
  it('creates no window before the app is ready', () => {
    const fake = start();

    expect(fake.windows).toHaveLength(0);
  });

  it('creates one window titled "DashCash" when the app is ready', async () => {
    const fake = start();

    await fake.ready();

    expect(fake.windows.map((window) => window.getTitle())).toEqual([
      'DashCash',
    ]);
  });

  it('enables the sandbox once, before the app is ready', async () => {
    const fake = start();

    expect(fake.sandboxCalls).toEqual(['before-ready']);

    await fake.ready();

    expect(fake.sandboxCalls).toEqual(['before-ready']);
  });

  it.each([
    {
      case: "a primary display's work area larger than 1440 × 900",
      workArea: { x: 0, y: 0, width: 2560, height: 1400 },
      size: { width: 1440, height: 900 },
    },
    {
      case: "a smaller primary display's work area",
      workArea: { x: 0, y: 25, width: 1366, height: 743 },
      size: { width: 1366, height: 743 },
    },
  ])(
    'sizes the window content $size.width × $size.height for $case',
    async ({ workArea, size }) => {
      const fake = start({ workArea });

      await fake.ready();

      expect(fake.windows[0]?.options).toMatchObject({
        ...size,
        useContentSize: true,
      });
    },
  );

  it("gives the window the web preferences of the Secure defaults and the App build's preload", async () => {
    const fake = start();

    await fake.ready();

    expect(fake.windows[0]?.options.webPreferences).toEqual({
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      spellcheck: false,
      preload: PRELOAD_PATH,
    });
  });

  it('registers one IPC handler per Channel when the app is ready, none before', async () => {
    const fake = start();

    expect(fake.ipcHandlers).toEqual([]);

    await fake.ready();

    expect(fake.ipcHandlers).toEqual([
      { channel: 'app:info', when: 'after-ready' },
      { channel: 'settings:read', when: 'after-ready' },
      { channel: 'settings:write', when: 'after-ready' },
      { channel: 'accounts:list', when: 'after-ready' },
      { channel: 'accounts:create', when: 'after-ready' },
      { channel: 'accounts:update', when: 'after-ready' },
      { channel: 'accounts:delete', when: 'after-ready' },
      { channel: 'categories:list', when: 'after-ready' },
      { channel: 'categories:create', when: 'after-ready' },
      { channel: 'categories:update', when: 'after-ready' },
      { channel: 'categories:merge', when: 'after-ready' },
      { channel: 'rules:list', when: 'after-ready' },
      { channel: 'rules:create', when: 'after-ready' },
      { channel: 'rules:update', when: 'after-ready' },
      { channel: 'rules:delete', when: 'after-ready' },
      { channel: 'import:detect', when: 'after-ready' },
      { channel: 'import:preview', when: 'after-ready' },
      { channel: 'import:commit', when: 'after-ready' },
    ]);
  });

  describe('import:commit', () => {
    // An invented file: the Header row and the lines below it.
    const toFile = (...lines: string[]) => ({
      name: 'invented-october.csv',
      content: new TextEncoder().encode(
        ['Datum;Empfänger;Verwendungszweck;Betrag;Saldo', ...lines].join('\n'),
      ),
    });

    const REQUEST = {
      accountId: 'acc-invented-a',
      file: toFile(
        '24.10.2026;Nordwind Markt;Einkauf Filiale 12;-86,40;913,60',
        '20.10.2026;Gärtnerei Süd;Pflanzen;-35,20;',
      ),
      mapping: { date: 0, amount: 3, merchant: 1, purpose: 2, balance: 4 },
      keptDuplicates: [],
      today: '2026-10-26',
    };

    // Starts the app and stores an account through its own connection.
    async function startWithAnAccount() {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();
      storeAccount(openedDatabase(), 'acc-invented-a', 'Invented A');
      return fake;
    }

    // The rows of the tables an Import writes to.
    function readImportTables() {
      const database = openedDatabase();
      return {
        bankProfiles: readStoredBankProfiles(database),
        imports: readStoredImports(database),
        transactions: readStoredTransactions(database),
      };
    }

    it('stores the Import and its Transactions in the Database it opened, through no other connection, and answers with nothing', async () => {
      const fake = await startWithAnAccount();

      await expect(
        fake.invoke('import:commit', REQUEST),
      ).resolves.toBeUndefined();

      const { imports, transactions } = readImportTables();
      expect(imports).toStrictEqual([
        {
          id: expect.any(String) as unknown,
          account_id: 'acc-invented-a',
          file_name: 'invented-october.csv',
          imported_day: '2026-10-26',
        },
      ]);
      const stored = {
        id: expect.any(String) as unknown,
        account_id: 'acc-invented-a',
        import_id: imports[0]?.['id'],
      };
      expect(transactions).toStrictEqual([
        {
          ...stored,
          day: '2026-10-24',
          cents: -8_640,
          merchant: 'Nordwind Markt',
          purpose: 'Einkauf Filiale 12',
        },
        {
          ...stored,
          day: '2026-10-20',
          cents: -3_520,
          merchant: 'Gärtnerei Süd',
          purpose: 'Pflanzen',
        },
      ]);
      expect(watch.connections()).toHaveLength(1);
    });

    it("rejects the page's promise for a refused request and writes nothing", async () => {
      const fake = await startWithAnAccount();
      await expect(
        fake.invoke('import:commit', REQUEST),
      ).resolves.toBeUndefined();
      const before = readImportTables();
      expect(before.transactions).toHaveLength(2);

      // A New row, then an Unreadable row: a day September lacks.
      await expect(
        fake.invoke('import:commit', {
          ...REQUEST,
          file: toFile(
            '05.10.2026;Möwe Reisen;Fahrkarte;-49,00;',
            '31.09.2026;Möwe Versand;Abo;-9,90;',
          ),
        }),
      ).rejects.toThrow('a row is unreadable');

      expect(readImportTables()).toStrictEqual(before);
    });
  });

  describe('import:detect', () => {
    const REQUEST = {
      file: {
        name: 'invented-october.csv',
        content: new TextEncoder().encode(
          [
            'Datum;Empfänger;Verwendungszweck;Betrag;Saldo',
            '24.10.2026;Nordwind Markt;Einkauf Filiale 12;-86,40;913,60',
          ].join('\n'),
        ),
      },
    };

    // Starts the app and stores, through its own connection, the file's Bank
    // profile and the account of its last Import.
    async function startWithAKnownBank() {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();
      const database = openedDatabase();
      storeAccount(database, 'acc-invented-a', 'Invented A');
      storeBankProfile(
        database,
        BANK_PROFILE_ROW.id,
        BANK_PROFILE_ROW.name,
        BANK_PROFILE_ROW.columns,
        BANK_PROFILE_ROW.mapping,
      );
      storeLastAccount(database, BANK_PROFILE_ROW.id, 'acc-invented-a');
      return fake;
    }

    it('answers for a stored profile from the Database it opened, through no other connection', async () => {
      const fake = await startWithAKnownBank();

      await expect(
        fake.invoke('import:detect', REQUEST),
      ).resolves.toStrictEqual({
        profileName: 'Invented Giro',
        accountId: 'acc-invented-a',
      });
      expect(watch.connections()).toHaveLength(1);
    });

    it("rejects the page's promise for a malformed request", async () => {
      const fake = await startWithAKnownBank();

      await expect(
        fake.invoke('import:detect', {
          file: { ...REQUEST.file, name: '' },
        }),
      ).rejects.toThrow('Refused a Bank detection: a malformed request');
    });
  });

  describe('import:preview', () => {
    const REQUEST = {
      accountId: 'acc-invented-a',
      file: {
        name: 'invented-october.csv',
        content: new TextEncoder().encode(
          [
            'Datum;Empfänger;Verwendungszweck;Betrag;Saldo',
            '24.10.2026;Nordwind Markt;Einkauf Filiale 12;-86,40;913,60',
            '20.10.2026;Gärtnerei Süd;Pflanzen;-35,20;',
          ].join('\n'),
        ),
      },
      mapping: null,
      keptDuplicates: [],
      today: '2026-10-26',
    };

    // Starts the app and stores, through its own connection, an account, the
    // file's Bank profile and the Transaction of its first row.
    async function startWithAnAccount() {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();
      const database = openedDatabase();
      storeAccount(database, 'acc-invented-a', 'Invented A');
      storeBankProfile(
        database,
        BANK_PROFILE_ROW.id,
        BANK_PROFILE_ROW.name,
        BANK_PROFILE_ROW.columns,
        BANK_PROFILE_ROW.mapping,
      );
      storeTransaction(
        database,
        'transaction-invented-a',
        'acc-invented-a',
        null,
        '2026-10-24',
        toCents(-8_640),
        'Nordwind Markt',
        'Einkauf Filiale 12',
      );
      return fake;
    }

    it('answers from the Database it opened, through no other connection', async () => {
      const fake = await startWithAnAccount();

      await expect(
        fake.invoke('import:preview', REQUEST),
      ).resolves.toStrictEqual({
        columns: ['Datum', 'Empfänger', 'Verwendungszweck', 'Betrag', 'Saldo'],
        firstRow: [
          '24.10.2026',
          'Nordwind Markt',
          'Einkauf Filiale 12',
          '-86,40',
          '913,60',
        ],
        profileName: 'Invented Giro',
        mapping: { date: 0, amount: 3, merchant: 1, purpose: 2, balance: 4 },
        rowCount: 2,
        unreadableLines: [],
        pendingCount: 0,
        period: { from: '2026-10-20', to: '2026-10-24' },
        newCount: 1,
        duplicates: [
          {
            place: 0,
            day: '2026-10-24',
            cents: -8_640,
            merchant: 'Nordwind Markt',
            purpose: 'Einkauf Filiale 12',
          },
        ],
        skippedCount: 1,
        totalSpending: -3_520,
        balanceCheck: {
          day: '2026-10-24',
          stated: 91_360,
          calculated: 140_800,
        },
        months: {
          current: { spending: 12_160, income: 0 },
          previous: { spending: 0, income: 0 },
        },
      });
      expect(watch.connections()).toHaveLength(1);
    });

    it("rejects the page's promise for a refused request", async () => {
      const fake = await startWithAnAccount();

      await expect(
        fake.invoke('import:preview', REQUEST),
      ).resolves.toMatchObject({ newCount: 1 });
      await expect(
        fake.invoke('import:preview', {
          ...REQUEST,
          file: { ...REQUEST.file, name: '' },
        }),
      ).rejects.toThrow();
    });
  });

  describe('rules:delete', () => {
    // Starts the app and stores two rules on Cash through its own connection:
    // the Built-in rule and, after it, one that is not built in.
    async function startWithTwoRules() {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();
      const database = openedDatabase();
      storeRule(
        database,
        'rule-invented-machine',
        'Invented Cash Machine',
        'cash',
        'contains',
        'merchantAndPurpose',
        1,
      );
      storeRule(database, 'rule-invented-kiosk', 'Invented Kiosk', 'cash');
      return fake;
    }

    it('deletes the rule in the Database it opened, so that rules:list answers without it, through no other connection', async () => {
      const fake = await startWithTwoRules();

      await expect(
        fake.invoke('rules:delete', { id: 'rule-invented-kiosk' }),
      ).resolves.toBeUndefined();

      await expect(fake.invoke('rules:list')).resolves.toStrictEqual([
        {
          id: 'rule-invented-machine',
          match: 'contains',
          pattern: 'Invented Cash Machine',
          field: 'merchantAndPurpose',
          categoryId: 'cash',
          builtIn: true,
          hits: 0,
        },
      ]);
      expect(watch.connections()).toHaveLength(1);
    });

    it("rejects the page's promise for a refused request and writes nothing", async () => {
      const fake = await startWithTwoRules();
      await expect(
        fake.invoke('rules:delete', { id: 'rule-invented-unknown' }),
      ).resolves.toBeUndefined();
      const before = readRuleRows(openedDatabase());
      expect(before).toHaveLength(2);

      await expect(
        fake.invoke('rules:delete', { id: 'rule-invented-machine' }),
      ).rejects.toThrow();
      await expect(
        fake.invoke('rules:delete', {
          id: 'rule-invented-kiosk',
          pattern: 'Invented Kiosk',
        }),
      ).rejects.toThrow();

      expect(readRuleRows(openedDatabase())).toStrictEqual(before);
    });
  });

  describe('rules:update', () => {
    // Starts the app and stores an invented category and a rule on Cash
    // through its own connection.
    async function startWithMachineRule() {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();
      const database = openedDatabase();
      storeCategory(
        database,
        'cat-invented-books',
        'Invented Books',
        21,
        'fixed',
      );
      storeRule(
        database,
        'rule-invented-machine',
        'Invented Cash Machine',
        'cash',
      );
      return fake;
    }

    const BOOKSHOP_UPDATE = {
      id: 'rule-invented-machine',
      match: 'contains',
      pattern: 'Invented Bookshop',
      field: 'merchantAndPurpose',
      categoryId: 'cat-invented-books',
    };

    it('stores the four values in the Database it opened, so that rules:list answers with them, through no other connection', async () => {
      const fake = await startWithMachineRule();

      await expect(
        fake.invoke('rules:update', BOOKSHOP_UPDATE),
      ).resolves.toBeUndefined();

      await expect(fake.invoke('rules:list')).resolves.toStrictEqual([
        { ...BOOKSHOP_UPDATE, builtIn: false, hits: 0 },
      ]);
      expect(watch.connections()).toHaveLength(1);
    });

    it("rejects the page's promise for a refused request and writes nothing", async () => {
      const fake = await startWithMachineRule();

      await expect(
        fake.invoke('rules:update', BOOKSHOP_UPDATE),
      ).resolves.toBeUndefined();
      await expect(
        fake.invoke('rules:update', {
          ...BOOKSHOP_UPDATE,
          match: 'exact',
          pattern: '',
        }),
      ).rejects.toThrow();

      expect(readRuleRows(openedDatabase())).toStrictEqual([
        {
          id: 'rule-invented-machine',
          match_type: 'contains',
          pattern: 'Invented Bookshop',
          field: 'merchantAndPurpose',
          category_id: 'cat-invented-books',
          built_in: 0,
        },
      ]);
    });
  });

  describe('rules:create', () => {
    const MACHINE_DRAFT = {
      match: 'contains',
      pattern: 'Invented Cash Machine',
      field: 'merchantAndPurpose',
      categoryId: 'cash',
    };

    it('stores the rule in the Database it opened, so that rules:list answers with it, through no other connection', async () => {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();

      await expect(
        fake.invoke('rules:create', MACHINE_DRAFT),
      ).resolves.toBeUndefined();

      await expect(fake.invoke('rules:list')).resolves.toStrictEqual([
        {
          ...MACHINE_DRAFT,
          id: expect.any(String) as unknown,
          builtIn: false,
          hits: 0,
        },
      ]);
      expect(readRuleRows(openedDatabase())).toHaveLength(1);
      expect(watch.connections()).toHaveLength(1);
    });

    it("rejects the page's promise for a refused request and writes nothing", async () => {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();

      await expect(
        fake.invoke('rules:create', MACHINE_DRAFT),
      ).resolves.toBeUndefined();
      await expect(
        fake.invoke('rules:create', { ...MACHINE_DRAFT, pattern: '' }),
      ).rejects.toThrow();

      expect(
        readRuleRows(openedDatabase()).map(({ pattern }) => pattern),
      ).toStrictEqual(['Invented Cash Machine']);
    });
  });

  describe('rules:list', () => {
    it('answers with the Rules of the Database it opened, through no other connection', async () => {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();

      await expect(fake.invoke('rules:list')).resolves.toStrictEqual([]);

      storeRule(
        openedDatabase(),
        'rule-invented-machine',
        'Invented Cash Machine',
        'cash',
        'contains',
      );

      await expect(fake.invoke('rules:list')).resolves.toStrictEqual([
        {
          id: 'rule-invented-machine',
          match: 'contains',
          pattern: 'Invented Cash Machine',
          field: 'merchant',
          categoryId: 'cash',
          builtIn: false,
          hits: 0,
        },
      ]);
      expect(watch.connections()).toHaveLength(1);
    });
  });

  describe('categories:merge', () => {
    // Starts the app and stores two invented categories through its own
    // connection.
    async function startWithBooksAndGarden() {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();
      const database = openedDatabase();
      storeCategory(
        database,
        'cat-invented-books',
        'Invented Books',
        21,
        'fixed',
      );
      storeCategory(
        database,
        'cat-invented-garden',
        'Invented Garden',
        28,
        'variable',
      );
      return fake;
    }

    const BOOKS_INTO_GARDEN = {
      id: 'cat-invented-books',
      replacementId: 'cat-invented-garden',
    };

    // The whole table once Invented Books is merged away.
    const ROWS_WITHOUT_BOOKS = [
      CASH_ROW,
      {
        id: 'cat-invented-garden',
        name: 'Invented Garden',
        colour: 28,
        kind: 'variable',
        built_in: 0,
      },
    ];

    it('deletes the category in the Database it opened, so that categories:list answers without it, through no other connection', async () => {
      const fake = await startWithBooksAndGarden();

      await expect(
        fake.invoke('categories:merge', BOOKS_INTO_GARDEN),
      ).resolves.toBeUndefined();

      expect(readCategoryRows(openedDatabase())).toStrictEqual(
        ROWS_WITHOUT_BOOKS,
      );
      await expect(fake.invoke('categories:list')).resolves.toMatchObject([
        { id: 'cash' },
        { id: 'cat-invented-garden' },
      ]);
      expect(watch.connections()).toHaveLength(1);
    });

    // The accepted merge first: without a handler every request rejects.
    it.each([
      {
        case: 'the Built-in category',
        request: { id: 'cash', replacementId: 'cat-invented-garden' },
      },
      {
        case: 'a category as its own replacement',
        request: {
          id: 'cat-invented-garden',
          replacementId: 'cat-invented-garden',
        },
      },
    ])(
      "rejects the page's promise for $case and writes nothing",
      async ({ request }) => {
        const fake = await startWithBooksAndGarden();
        await expect(
          fake.invoke('categories:merge', BOOKS_INTO_GARDEN),
        ).resolves.toBeUndefined();

        await expect(
          fake.invoke('categories:merge', request),
        ).rejects.toThrow();

        expect(readCategoryRows(openedDatabase())).toStrictEqual(
          ROWS_WITHOUT_BOOKS,
        );
      },
    );
  });

  describe('categories:update', () => {
    // Starts the app and stores an invented category through its own
    // connection.
    async function startWithBooks() {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();
      const [database] = watch.connections();
      if (database === undefined) {
        throw new Error('startApp opened no Database');
      }
      storeCategory(
        database,
        'cat-invented-books',
        'Invented Books',
        21,
        'fixed',
      );
      return fake;
    }

    const COMICS_UPDATE = {
      id: 'cat-invented-books',
      name: 'Invented Comics',
      colour: 34,
    };

    it('stores the name and the colour in the Database it opened, so that categories:list answers with them, through no other connection', async () => {
      const fake = await startWithBooks();

      await expect(
        fake.invoke('categories:update', COMICS_UPDATE),
      ).resolves.toBeUndefined();

      expect(storedCategories()).toStrictEqual([
        { ...COMICS_UPDATE, kind: 'fixed', built_in: 0 },
      ]);
      await expect(fake.invoke('categories:list')).resolves.toMatchObject([
        { id: 'cash' },
        { ...COMICS_UPDATE, kind: 'fixed', builtIn: false },
      ]);
      expect(watch.connections()).toHaveLength(1);
    });

    it("rejects the page's promise for a refused request and writes nothing", async () => {
      const fake = await startWithBooks();

      await expect(
        fake.invoke('categories:update', COMICS_UPDATE),
      ).resolves.toBeUndefined();
      await expect(
        fake.invoke('categories:update', {
          ...COMICS_UPDATE,
          name: '',
          colour: 35,
        }),
      ).rejects.toThrow();

      expect(storedCategories()).toStrictEqual([
        { ...COMICS_UPDATE, kind: 'fixed', built_in: 0 },
      ]);
    });
  });

  describe('categories:create', () => {
    const BOOKS_DRAFT = { name: 'Invented Books', colour: 21, kind: 'fixed' };

    it('stores the category in the Database it opened, so that categories:list answers with it, through no other connection', async () => {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();

      await expect(
        fake.invoke('categories:create', BOOKS_DRAFT),
      ).resolves.toBeUndefined();

      expect(storedCategories()).toStrictEqual([
        { ...BOOKS_DRAFT, id: expect.any(String) as unknown, built_in: 0 },
      ]);
      await expect(fake.invoke('categories:list')).resolves.toMatchObject([
        { id: 'cash' },
        { ...BOOKS_DRAFT, builtIn: false },
      ]);
      expect(watch.connections()).toHaveLength(1);
    });

    it("rejects the page's promise for a refused request and writes nothing", async () => {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();

      await expect(
        fake.invoke('categories:create', BOOKS_DRAFT),
      ).resolves.toBeUndefined();
      await expect(
        fake.invoke('categories:create', { ...BOOKS_DRAFT, name: '' }),
      ).rejects.toThrow();

      expect(storedCategories().map(({ name }) => name)).toStrictEqual([
        'Invented Books',
      ]);
    });
  });

  describe('categories:list', () => {
    it('answers with the Categories of the Database it opened, through no other connection', async () => {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();
      const cash = {
        id: 'cash',
        name: 'Cash',
        colour: 10,
        kind: 'variable',
        builtIn: true,
        transactionCount: 0,
        ruleCount: 0,
      };

      await expect(fake.invoke('categories:list')).resolves.toStrictEqual([
        cash,
      ]);

      const [database] = watch.connections();
      if (database === undefined) {
        throw new Error('startApp opened no Database');
      }
      storeCategory(
        database,
        'cat-invented-rent',
        'Invented Rent',
        23,
        'fixed',
      );

      await expect(fake.invoke('categories:list')).resolves.toStrictEqual([
        cash,
        {
          id: 'cat-invented-rent',
          name: 'Invented Rent',
          colour: 23,
          kind: 'fixed',
          builtIn: false,
          transactionCount: 0,
          ruleCount: 0,
        },
      ]);
      expect(watch.connections()).toHaveLength(1);
    });
  });

  describe('accounts:delete', () => {
    // An invented Account draft of a giro, with Today as its Anchor day.
    const GIRO_DRAFT = {
      name: 'Invented Giro',
      type: 'income',
      balanceToday: 354_612,
      goal: 5_000,
      settledFrom: null,
      today: '2026-10-01',
    } as const;

    // Every row of both accounts tables, read through the app's own
    // connection.
    function storedRows(): {
      accounts: Record<string, unknown>[];
      corrections: Record<string, unknown>[];
    } {
      const [database] = watch.connections();
      const read = (sql: string) =>
        database
          ?.prepare(sql)
          .all()
          .map((row) => ({ ...row })) ?? [];
      return {
        accounts: read(
          'SELECT name, type, settled_from FROM accounts ORDER BY rowid',
        ),
        corrections: read(
          'SELECT day, cents FROM balance_corrections ORDER BY id',
        ),
      };
    }

    // Creates the giro, with a Balance correction, and a credit card settled
    // from it, all through the Channels, and answers both ids.
    async function createGiroAndCard(
      fake: ReturnType<typeof start>,
    ): Promise<{ giro: string; card: string }> {
      await fake.invoke('accounts:create', GIRO_DRAFT);
      const [giro] = (await fake.invoke('accounts:list')) as { id: string }[];
      if (giro === undefined) {
        throw new Error('accounts:create stored no account');
      }
      await fake.invoke('accounts:update', {
        ...GIRO_DRAFT,
        id: giro.id,
        balanceToday: 366_372,
        today: '2026-10-26',
      });
      await fake.invoke('accounts:create', {
        ...GIRO_DRAFT,
        name: 'Invented Visa',
        type: 'card',
        balanceToday: -8_640,
        settledFrom: giro.id,
      });
      const [, card] = (await fake.invoke('accounts:list')) as {
        id: string;
      }[];
      if (card === undefined) {
        throw new Error('accounts:create stored no credit card');
      }
      return { giro: giro.id, card: card.id };
    }

    it('deletes the account and its Balance corrections in the Database it opened, and the credit card settled from it keeps none, so that accounts:list answers without it, through no other connection', async () => {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();
      const { giro, card } = await createGiroAndCard(fake);
      expect(storedRows().corrections).toHaveLength(1);

      await expect(
        fake.invoke('accounts:delete', { id: giro }),
      ).resolves.toBeUndefined();

      expect(storedRows()).toStrictEqual({
        accounts: [{ name: 'Invented Visa', type: 'card', settled_from: null }],
        corrections: [],
      });
      await expect(fake.invoke('accounts:list')).resolves.toStrictEqual([
        {
          id: card,
          name: 'Invented Visa',
          type: 'card',
          balanceToday: -8_640,
          goal: 5_000,
          settledFrom: null,
          lastImport: null,
        },
      ]);
      expect(watch.connections()).toHaveLength(1);
    });

    it("rejects the page's promise for a refused request and writes nothing", async () => {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();
      const { giro } = await createGiroAndCard(fake);
      await expect(
        fake.invoke('accounts:delete', { id: 'acc-invented-unknown' }),
      ).resolves.toBeUndefined();
      const before = storedRows();

      await expect(
        fake.invoke('accounts:delete', { id: giro, name: 'Invented Giro' }),
      ).rejects.toThrow();
      await expect(fake.invoke('accounts:delete', giro)).rejects.toThrow();

      expect(storedRows()).toStrictEqual(before);
    });
  });

  describe('accounts:update', () => {
    // An invented Account draft of a giro, with Today as its Anchor day.
    const GIRO_DRAFT = {
      name: 'Invented Giro',
      type: 'income',
      balanceToday: 354_612,
      goal: 5_000,
      settledFrom: null,
      today: '2026-10-01',
    } as const;

    // Every row of both accounts tables, read through the app's own
    // connection.
    function storedRows(): {
      accounts: Record<string, unknown>[];
      corrections: Record<string, unknown>[];
    } {
      const [database] = watch.connections();
      const read = (sql: string) =>
        database
          ?.prepare(sql)
          .all()
          .map((row) => ({ ...row })) ?? [];
      return {
        accounts: read(
          'SELECT name, type, anchor_cents, anchor_day, goal_cents, settled_from FROM accounts ORDER BY rowid',
        ),
        corrections: read(
          'SELECT day, cents FROM balance_corrections ORDER BY id',
        ),
      };
    }

    // Creates the giro through accounts:create and answers its id.
    async function createGiro(fake: ReturnType<typeof start>): Promise<string> {
      await fake.invoke('accounts:create', GIRO_DRAFT);
      const accounts = (await fake.invoke('accounts:list')) as { id: string }[];
      const [account] = accounts;
      if (account === undefined) {
        throw new Error('accounts:create stored no account');
      }
      return account.id;
    }

    it('changes the account in the Database it opened, with a Balance correction dated Today, so that accounts:list answers with the balance entered, through no other connection', async () => {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();
      const id = await createGiro(fake);

      await expect(
        fake.invoke('accounts:update', {
          ...GIRO_DRAFT,
          id,
          name: 'Invented Giro renamed',
          balanceToday: 366_372,
          goal: 7_500,
          today: '2026-10-26',
        }),
      ).resolves.toBeUndefined();

      expect(storedRows()).toStrictEqual({
        accounts: [
          {
            name: 'Invented Giro renamed',
            type: 'income',
            anchor_cents: 354_612,
            anchor_day: '2026-10-01',
            goal_cents: 7_500,
            settled_from: null,
          },
        ],
        corrections: [{ day: '2026-10-26', cents: 11_760 }],
      });
      await expect(fake.invoke('accounts:list')).resolves.toStrictEqual([
        {
          id,
          name: 'Invented Giro renamed',
          type: 'income',
          balanceToday: 366_372,
          goal: 7_500,
          settledFrom: null,
          lastImport: null,
        },
      ]);
      expect(watch.connections()).toHaveLength(1);
    });

    it("rejects the page's promise for a refused request and writes nothing", async () => {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();
      const id = await createGiro(fake);
      await expect(
        fake.invoke('accounts:update', { ...GIRO_DRAFT, id, goal: 7_500 }),
      ).resolves.toBeUndefined();
      const before = storedRows();

      await expect(
        fake.invoke('accounts:update', { ...GIRO_DRAFT, id, name: '' }),
      ).rejects.toThrow();
      await expect(
        fake.invoke('accounts:update', {
          ...GIRO_DRAFT,
          id,
          balanceToday: 366_372,
          type: 'card',
          settledFrom: 'acc-invented-unknown',
        }),
      ).rejects.toThrow();

      expect(storedRows()).toStrictEqual(before);
    });
  });

  describe('accounts:create', () => {
    // An invented Account draft of a giro, with Today as its Anchor day.
    const GIRO_DRAFT = {
      name: 'Invented Giro',
      type: 'income',
      balanceToday: 354_612,
      goal: 5_000,
      settledFrom: null,
      today: '2026-10-26',
    } as const;

    // Every row of the accounts table, read through the app's own connection.
    function storedAccounts(): Record<string, unknown>[] {
      const [database] = watch.connections();
      return (
        database
          ?.prepare(
            'SELECT name, type, anchor_cents, anchor_day, goal_cents, settled_from FROM accounts ORDER BY rowid',
          )
          .all()
          .map((row) => ({ ...row })) ?? []
      );
    }

    it('stores the account in the Database it opened, so that accounts:list answers with it, through no other connection', async () => {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();

      await expect(
        fake.invoke('accounts:create', GIRO_DRAFT),
      ).resolves.toBeUndefined();

      expect(storedAccounts()).toStrictEqual([
        {
          name: 'Invented Giro',
          type: 'income',
          anchor_cents: 354_612,
          anchor_day: '2026-10-26',
          goal_cents: 5_000,
          settled_from: null,
        },
      ]);
      await expect(fake.invoke('accounts:list')).resolves.toStrictEqual([
        {
          id: expect.any(String) as unknown,
          name: 'Invented Giro',
          type: 'income',
          balanceToday: 354_612,
          goal: 5_000,
          settledFrom: null,
          lastImport: null,
        },
      ]);
      expect(watch.connections()).toHaveLength(1);
    });

    it("rejects the page's promise for a refused request and writes nothing", async () => {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();

      await expect(
        fake.invoke('accounts:create', GIRO_DRAFT),
      ).resolves.toBeUndefined();
      await expect(
        fake.invoke('accounts:create', { ...GIRO_DRAFT, name: '' }),
      ).rejects.toThrow();
      await expect(
        fake.invoke('accounts:create', {
          ...GIRO_DRAFT,
          type: 'card',
          settledFrom: 'acc-invented-unknown',
        }),
      ).rejects.toThrow();

      expect(storedAccounts().map(({ name }) => name)).toStrictEqual([
        'Invented Giro',
      ]);
    });
  });

  describe('accounts:list', () => {
    // Rows of the accounts tables, written through the app's own connection.
    function storeAccount(
      id: string,
      name: string,
      type: string,
      settledFrom: string | null,
    ): void {
      const [database] = watch.connections();
      database
        ?.prepare(
          `INSERT INTO accounts
             (id, name, type, anchor_cents, anchor_day, goal_cents, settled_from)
           VALUES (?, ?, ?, 354612, '2026-10-01', 5000, ?)`,
        )
        .run(id, name, type, settledFrom);
    }

    function storeCorrection(accountId: string): void {
      const [database] = watch.connections();
      database
        ?.prepare(
          "INSERT INTO balance_corrections (account_id, day, cents) VALUES (?, '2026-10-26', -2500)",
        )
        .run(accountId);
    }

    it('answers with the Accounts of the Database it opened, through no other connection', async () => {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();

      await expect(fake.invoke('accounts:list')).resolves.toStrictEqual([]);

      storeAccount('acc-invented-giro', 'Postbank Giro', 'income', null);
      storeAccount(
        'acc-invented-card',
        'Visa Card',
        'card',
        'acc-invented-giro',
      );
      storeCorrection('acc-invented-card');

      await expect(fake.invoke('accounts:list')).resolves.toStrictEqual([
        {
          id: 'acc-invented-giro',
          name: 'Postbank Giro',
          type: 'income',
          balanceToday: 354_612,
          goal: 5_000,
          settledFrom: null,
          lastImport: null,
        },
        {
          id: 'acc-invented-card',
          name: 'Visa Card',
          type: 'card',
          balanceToday: 352_112,
          goal: 5_000,
          settledFrom: 'acc-invented-giro',
          lastImport: null,
        },
      ]);
      expect(watch.connections()).toHaveLength(1);
    });

    it("rejects the page's promise once the Database is closed on will-quit", async () => {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();

      await expect(fake.invoke('accounts:list')).resolves.toStrictEqual([]);

      fake.app.emit('will-quit', { preventDefault: () => undefined });

      await expect(fake.invoke('accounts:list')).rejects.toThrow();
    });
  });

  describe('settings:write', () => {
    // Every row of the settings table, read through the app's own connection.
    function storedRows(): { key: unknown; value: unknown }[] {
      const [database] = watch.connections();
      return (
        database
          ?.prepare('SELECT key, value FROM settings ORDER BY key')
          .all()
          .map(({ key, value }) => ({ key, value })) ?? []
      );
    }

    it('writes the User settings into the Database it opened, through no other connection', async () => {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();

      await expect(
        fake.invoke('settings:write', {
          route: { page: 'compare', accountId: 'acc-invented-5' },
          sidebarCompact: true,
        }),
      ).resolves.toBeUndefined();

      expect(
        storedRows().map(({ key, value }) => ({
          key,
          value:
            typeof value === 'string' ? (JSON.parse(value) as unknown) : value,
        })),
      ).toStrictEqual([
        {
          key: 'route',
          value: { page: 'compare', accountId: 'acc-invented-5' },
        },
        { key: 'sidebarCompact', value: true },
      ]);
      await expect(fake.invoke('settings:read')).resolves.toStrictEqual({
        route: { page: 'compare', accountId: 'acc-invented-5' },
        sidebarCompact: true,
      });
      expect(watch.connections()).toHaveLength(1);
    });

    it("rejects the page's promise for a refused request and writes nothing", async () => {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();

      await expect(
        fake.invoke('settings:write', { sidebarCompact: false }),
      ).resolves.toBeUndefined();
      await expect(
        fake.invoke('settings:write', {
          sidebarCompact: true,
          theme: 'invented-dark',
        }),
      ).rejects.toThrow();

      expect(storedRows()).toStrictEqual([
        { key: 'sidebarCompact', value: 'false' },
      ]);
    });

    it("rejects the page's promise once the Database is closed on will-quit", async () => {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();

      await expect(
        fake.invoke('settings:write', { sidebarCompact: true }),
      ).resolves.toBeUndefined();

      fake.app.emit('will-quit', { preventDefault: () => undefined });

      await expect(
        fake.invoke('settings:write', { sidebarCompact: false }),
      ).rejects.toThrow();
    });
  });

  describe('settings:read', () => {
    // A row of the settings table, written through the app's own connection.
    function storeSetting(key: string, value: string): void {
      const [database] = watch.connections();
      database
        ?.prepare('INSERT INTO settings (key, value) VALUES (?, ?)')
        .run(key, value);
    }

    it('answers with the User settings of the Database it opened, through no other connection', async () => {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();

      await expect(fake.invoke('settings:read')).resolves.toStrictEqual({});

      storeSetting(
        'route',
        JSON.stringify({ page: 'import', accountId: 'acc-invented-3' }),
      );
      storeSetting('sidebarCompact', 'true');
      storeSetting('invented-unknown', '"left out"');

      await expect(fake.invoke('settings:read')).resolves.toStrictEqual({
        route: { page: 'import', accountId: 'acc-invented-3' },
        sidebarCompact: true,
      });
      expect(watch.connections()).toHaveLength(1);
    });

    it('ignores what the page sends', async () => {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();

      storeSetting('sidebarCompact', 'false');

      await expect(fake.invoke('settings:read')).resolves.toStrictEqual({
        sidebarCompact: false,
      });
      await expect(
        fake.invoke('settings:read', { sidebarCompact: true }),
      ).resolves.toStrictEqual({ sidebarCompact: false });
      await expect(
        fake.invoke('settings:read', {
          route: { page: 'import', accountId: 'acc-invented-3' },
        }),
      ).resolves.toStrictEqual({ sidebarCompact: false });
    });

    it("rejects the page's promise once the Database is closed on will-quit", async () => {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();

      await expect(fake.invoke('settings:read')).resolves.toStrictEqual({});

      fake.app.emit('will-quit', { preventDefault: () => undefined });

      await expect(fake.invoke('settings:read')).rejects.toThrow();
    });
  });

  it("answers the page's app:info with the App version, ignoring what the page sends", async () => {
    const fake = start({ version: '4.5.6-invented' });
    await fake.ready();

    await expect(fake.invoke('app:info')).resolves.toStrictEqual({
      version: '4.5.6-invented',
    });
    await expect(
      fake.invoke('app:info', { version: '6.6.6-forged' }),
    ).resolves.toStrictEqual({ version: '4.5.6-invented' });
  });

  describe('Sender check', () => {
    const devFrame = { url: `${DEV_URL}/index.html`, origin: DEV_URL };
    const otherPortFrame = {
      url: 'http://localhost:5174/index.html',
      origin: 'http://localhost:5174',
    };

    it.each([
      {
        case: 'packaged, even with ELECTRON_RENDERER_URL set',
        isPackaged: true,
        env: { ELECTRON_RENDERER_URL: DEV_URL },
      },
      {
        case: 'not packaged without ELECTRON_RENDERER_URL',
        isPackaged: false,
        env: {},
      },
    ])(
      "refuses app:info from the dev server's origin when $case",
      async ({ isPackaged, env }) => {
        const fake = start({ isPackaged }, env);
        await fake.ready();

        await expect(fake.invokeFrom(devFrame, 'app:info')).rejects.toThrow(
          /Error: Refused app:info from http:\/\/localhost:5173$/,
        );
      },
    );

    it("answers app:info from the dev server's origin when not packaged with ELECTRON_RENDERER_URL set, and refuses another origin", async () => {
      const fake = start(
        { isPackaged: false, version: '4.5.6-invented' },
        { ELECTRON_RENDERER_URL: DEV_URL },
      );
      await fake.ready();

      await expect(fake.invokeFrom(devFrame, 'app:info')).resolves.toEqual({
        version: '4.5.6-invented',
      });
      await expect(fake.invokeFrom(otherPortFrame, 'app:info')).rejects.toThrow(
        /Error: Refused app:info from http:\/\/localhost:5174$/,
      );
    });

    it('refuses app:info from a missing frame', async () => {
      const fake = start({ isPackaged: true });
      await fake.ready();

      await expect(fake.invokeFrom(null, 'app:info')).rejects.toThrow(
        /Error: Refused app:info from .+$/,
      );
    });
  });

  it('keeps the window hidden until ready-to-show, then shows it', async () => {
    const fake = start();
    await fake.ready();
    const [window] = fake.windows;

    expect(window?.isVisible()).toBe(false);

    window?.emitReadyToShow();

    expect(window?.isVisible()).toBe(true);
  });

  it.each([
    {
      case: 'packaged, even with ELECTRON_RENDERER_URL set',
      isPackaged: true,
      env: { ELECTRON_RENDERER_URL: DEV_URL },
    },
    {
      case: 'not packaged without ELECTRON_RENDERER_URL',
      isPackaged: false,
      env: {},
    },
  ])(
    'loads app://dashcash/index.html, and nothing else, when $case',
    async ({ isPackaged, env }) => {
      const fake = start({ isPackaged }, env);

      await fake.ready();

      expect(fake.windows[0]?.pageLoads()).toEqual([
        { kind: 'url', url: APP_INDEX_URL },
      ]);
    },
  );

  it('loads the dev server URL when not packaged with ELECTRON_RENDERER_URL set', async () => {
    const fake = start(
      { isPackaged: false },
      { ELECTRON_RENDERER_URL: DEV_URL },
    );

    await fake.ready();

    expect(fake.windows[0]?.loadedPage()).toEqual({
      kind: 'url',
      url: DEV_URL,
    });
  });

  it('registers the scheme app as privileged, standard and secure, once, before the app is ready', async () => {
    const fake = start();

    expect(fake.privilegedSchemes).toEqual([
      {
        when: 'before-ready',
        schemes: [
          {
            scheme: 'app',
            privileges: expect.objectContaining({
              standard: true,
              secure: true,
            }) as unknown,
          },
        ],
      },
    ]);

    await fake.ready();

    expect(fake.privilegedSchemes).toHaveLength(1);
  });

  it('registers the handler of the scheme app, once, when the app is ready', async () => {
    const fake = start();

    await fake.ready();

    expect(fake.protocolHandlers).toEqual([
      { scheme: 'app', when: 'after-ready' },
    ]);
  });

  it('follows the startup order of the design log', async () => {
    const fake = start();

    expect(fake.startupCalls).toEqual([
      'app.requestSingleInstanceLock',
      'app.enableSandbox',
      'protocol.registerSchemesAsPrivileged',
    ]);

    await fake.ready();

    // The protocol handler, then the session's permission handlers (in
    // either order), then the IPC handlers (app:info, settings:read,
    // settings:write, accounts:list, accounts:create, accounts:update,
    // accounts:delete, categories:list, categories:create,
    // categories:update, categories:merge, rules:list, rules:create,
    // rules:update, rules:delete, import:detect, import:preview and
    // import:commit), then the window.
    const calls = fake.startupCalls;
    expect(calls.slice(0, 5)).toEqual([
      'app.requestSingleInstanceLock',
      'app.enableSandbox',
      'protocol.registerSchemesAsPrivileged',
      'ready',
      'protocol.handle',
    ]);
    expect([...calls.slice(5, 7)].sort()).toEqual([
      'session.setPermissionCheckHandler',
      'session.setPermissionRequestHandler',
    ]);
    expect(calls.slice(7)).toEqual([
      'ipcMain.handle',
      'ipcMain.handle',
      'ipcMain.handle',
      'ipcMain.handle',
      'ipcMain.handle',
      'ipcMain.handle',
      'ipcMain.handle',
      'ipcMain.handle',
      'ipcMain.handle',
      'ipcMain.handle',
      'ipcMain.handle',
      'ipcMain.handle',
      'ipcMain.handle',
      'ipcMain.handle',
      'ipcMain.handle',
      'ipcMain.handle',
      'ipcMain.handle',
      'ipcMain.handle',
      'new BrowserWindow',
    ]);
  });

  describe('Debug port', () => {
    // The cause an invalid DASHCASH_DEBUG_PORT ends in (design log Q28).
    const INVALID_PORT_CAUSE =
      'DASHCASH_DEBUG_PORT must be a whole number from 1 to 65535.';

    it.each([
      { case: 'unset', env: {}, port: '9222' },
      { case: '9333', env: { DASHCASH_DEBUG_PORT: '9333' }, port: '9333' },
    ])(
      'appends remote-debugging-port=$port once, before the app is ready, right before the lock, the sandbox and the scheme, in dev with DASHCASH_DEBUG_PORT $case',
      async ({ env, port }) => {
        const fake = start(
          { isPackaged: false },
          { ELECTRON_RENDERER_URL: DEV_URL, ...env },
        );

        expect(fake.commandLineSwitches).toEqual([
          { name: 'remote-debugging-port', value: port, when: 'before-ready' },
        ]);
        expect(fake.startupCalls).toEqual([
          'app.commandLine.appendSwitch',
          'app.requestSingleInstanceLock',
          'app.enableSandbox',
          'protocol.registerSchemesAsPrivileged',
        ]);

        await fake.ready();

        expect(fake.commandLineSwitches).toHaveLength(1);
        expect(fake.startupCalls.slice(0, 6)).toEqual([
          'app.commandLine.appendSwitch',
          'app.requestSingleInstanceLock',
          'app.enableSandbox',
          'protocol.registerSchemesAsPrivileged',
          'ready',
          'protocol.handle',
        ]);
        expect(fake.errorBoxes).toEqual([]);
        expect(fake.windows).toHaveLength(1);
      },
    );

    it.each([
      { case: 'unset', override: false },
      { case: 'an absolute path', override: true },
    ])(
      'ends an invalid DASHCASH_DEBUG_PORT in dev in the Startup error with the resolved Data folder, with DASHCASH_DATA_FOLDER $case: no userData change, no lock, no sandbox, no scheme, no Database, no window',
      async ({ override }) => {
        const userData = freshPath('user-data');
        const folder = override ? freshPath('data') : userData;
        const fake = start(
          { isPackaged: false, userData },
          {
            ELECTRON_RENDERER_URL: DEV_URL,
            DASHCASH_DEBUG_PORT: '65536',
            ...(override ? { DASHCASH_DATA_FOLDER: folder } : {}),
          },
        );

        expect(fake.errorBoxes).toEqual([
          {
            title: STARTUP_ERROR_TITLE,
            content: `${INVALID_PORT_CAUSE}\n\nData folder: ${folder}`,
            quitsBefore: 0,
          },
        ]);
        expect(fake.quitCount()).toBe(1);
        expect(fake.commandLineSwitches).toEqual([]);
        expect(fake.lockRequests).toEqual([]);
        expect(fake.sandboxCalls).toEqual([]);
        expect(fake.privilegedSchemes).toEqual([]);
        expect(fake.pathChanges).toEqual([]);
        expect(fake.app.getPath('userData')).toBe(userData);

        await fake.ready();

        expect(fake.errorBoxes).toHaveLength(1);
        expect(fake.quitCount()).toBe(1);
        expect(fake.lockRequests).toEqual([]);
        expect(fake.sandboxCalls).toEqual([]);
        expect(fake.privilegedSchemes).toEqual([]);
        expect(fake.pathChanges).toEqual([]);
        expect(fake.app.getPath('userData')).toBe(userData);
        expect(existsSync(folder)).toBe(false);
        expect(watch.connections()).toEqual([]);
        expect(fake.protocolHandlers).toEqual([]);
        expect(fake.ipcHandlers).toEqual([]);
        expect(fake.windows).toEqual([]);
      },
    );
  });

  describe('session hardening', () => {
    it.each([
      'https://example.com/',
      'file:///C:/invented/index.html',
      'app://dashcash.evil/index.html',
      'app://evil-dashcash/index.html',
    ])(
      'keeps the main window on app://dashcash: allows same-origin navigation, prevents navigating or redirecting to %s',
      async (url) => {
        const fake = start({ isPackaged: true });
        await fake.ready();
        const contents = fake.windows[0]?.webContents;

        expect(contents?.navigate(url)).toBe('prevented');
        expect(contents?.redirect(url)).toBe('prevented');
        expect(contents?.navigate('app://dashcash/other.html')).toBe('allowed');
        expect(contents?.redirect('app://dashcash/index.html')).toBe('allowed');
      },
    );

    it.each([
      {
        case: 'packaged, even with ELECTRON_RENDERER_URL set',
        isPackaged: true,
        env: { ELECTRON_RENDERER_URL: DEV_URL },
        outcome: 'prevented',
      },
      {
        case: 'not packaged without ELECTRON_RENDERER_URL',
        isPackaged: false,
        env: {},
        outcome: 'prevented',
      },
      {
        case: 'not packaged with ELECTRON_RENDERER_URL set',
        isPackaged: false,
        env: { ELECTRON_RENDERER_URL: DEV_URL },
        outcome: 'allowed',
      },
    ])(
      "navigation to the dev server's origin is $outcome when $case, and to another origin prevented",
      async ({ isPackaged, env, outcome }) => {
        const fake = start({ isPackaged }, env);
        await fake.ready();
        const contents = fake.windows[0]?.webContents;

        expect(contents?.navigate('http://localhost:5174/')).toBe('prevented');
        expect(contents?.navigate(`${DEV_URL}/index.html`)).toBe(outcome);
      },
    );

    it('denies every window open from the main window', async () => {
      const fake = start();
      await fake.ready();
      const contents = fake.windows[0]?.webContents;

      expect(contents?.openWindow('app://dashcash/index.html')).toEqual({
        action: 'deny',
      });
      expect(contents?.openWindow('https://example.com/')).toEqual({
        action: 'deny',
      });
    });

    it('prevents a webview in the main window', async () => {
      const fake = start();
      await fake.ready();
      const contents = fake.windows[0]?.webContents;

      expect(contents?.attachWebview('https://example.com/')).toBe('prevented');
    });

    it('denies every permission request and check of the session', async () => {
      const fake = start();
      await fake.ready();
      const contents = fake.windows[0]?.webContents;

      await expect(
        fake.requestPermission('media', APP_INDEX_URL, contents),
      ).resolves.toBe(false);
      expect(fake.checkPermission('media', 'app://dashcash', contents)).toBe(
        false,
      );
    });
  });

  it("serves the build's renderer folder through app://dashcash", async () => {
    // A temporary app path holding an invented built page.
    const appPath = mkdtempSync(join(tmpdir(), 'dashcash-start-app-'));
    try {
      const rendererFolder = join(appPath, 'out', 'renderer');
      mkdirSync(rendererFolder, { recursive: true });
      const page = '<!doctype html><title>Invented built page</title>';
      writeFileSync(join(rendererFolder, 'index.html'), page);
      const fake = start({ appPath, isPackaged: true });
      await fake.ready();

      const response = await fake.request(APP_INDEX_URL);

      expect(response?.status).toBe(200);
      expect(await response?.text()).toBe(page);
    } finally {
      rmSync(appPath, { recursive: true, force: true });
    }
  });

  it('does not quit while a window is open', async () => {
    const fake = start();

    await fake.ready();

    expect(fake.quitCount()).toBe(0);
  });

  it('quits when all windows are closed', async () => {
    const fake = start();
    await fake.ready();

    fake.windows[0]?.close();

    expect(fake.quitCount()).toBe(1);
  });

  it("keeps Electron's default menu", async () => {
    const fake = start();

    await fake.ready();

    expect(fake.menuChanges).toEqual([]);
  });

  describe('Data folder', () => {
    it.each([
      { case: 'unset', env: {} },
      { case: 'empty', env: { DASHCASH_DATA_FOLDER: '' } },
    ])(
      'leaves userData where it is and creates it when the app is ready, with DASHCASH_DATA_FOLDER $case',
      async ({ env }) => {
        const userData = freshPath('user-data');
        const fake = start({ userData }, env);

        expect(fake.pathChanges).toEqual([]);
        expect(existsSync(userData)).toBe(false);

        await fake.ready();

        expect(fake.pathChanges).toEqual([]);
        expect(isFolder(userData)).toBe(true);
        expect(fake.errorBoxes).toEqual([]);
        expect(fake.windows).toHaveLength(1);
      },
    );

    it('sets userData to an absolute DASHCASH_DATA_FOLDER first of all, once, before the app is ready', async () => {
      const folder = freshPath('data');
      const fake = start({}, { DASHCASH_DATA_FOLDER: folder });

      expect(fake.pathChanges).toEqual([
        { name: 'userData', path: folder, when: 'before-ready' },
      ]);
      expect(fake.startupCalls[0]).toBe('app.setPath');
      expect(fake.app.getPath('userData')).toBe(folder);

      await fake.ready();

      expect(fake.pathChanges).toHaveLength(1);
    });

    it('creates a missing Data folder, its parents included, when the app is ready, then opens the window', async () => {
      const folder = join(freshPath('parent'), 'nested', 'data');
      const fake = start({}, { DASHCASH_DATA_FOLDER: folder });

      expect(existsSync(folder)).toBe(false);

      await fake.ready();

      expect(isFolder(folder)).toBe(true);
      expect(fake.errorBoxes).toEqual([]);
      expect(fake.windows).toHaveLength(1);
    });

    it('keeps an existing Data folder and what it holds', async () => {
      const folder = freshPath('data');
      mkdirSync(folder);
      const kept = join(folder, 'invented-kept.txt');
      writeFileSync(kept, 'invented content');
      const fake = start({}, { DASHCASH_DATA_FOLDER: folder });

      await fake.ready();

      expect(readFileSync(kept, 'utf8')).toBe('invented content');
      expect(fake.errorBoxes).toEqual([]);
      expect(fake.windows).toHaveLength(1);
    });

    it('ends a relative DASHCASH_DATA_FOLDER in the Startup error before the app is ready, and creates no window', async () => {
      const relative = join('invented-relative', 'data');
      const fake = start({}, { DASHCASH_DATA_FOLDER: relative });

      expect(fake.errorBoxes).toEqual([
        {
          title: STARTUP_ERROR_TITLE,
          content: `DASHCASH_DATA_FOLDER must be an absolute path.\n\nData folder: ${relative}`,
          quitsBefore: 0,
        },
      ]);
      expect(fake.quitCount()).toBe(1);
      expect(fake.pathChanges).toEqual([]);

      await fake.ready();

      expect(fake.errorBoxes).toHaveLength(1);
      expect(fake.windows).toEqual([]);
      expect(fake.ipcHandlers).toEqual([]);
      expect(fake.protocolHandlers).toEqual([]);
      expect(existsSync(resolve('invented-relative'))).toBe(false);
    });

    it('ends a Data folder that cannot be created in the Startup error with its cause, and creates no window', async () => {
      // A file where the Data folder's parent should be.
      const blocker = freshPath('blocker');
      writeFileSync(blocker, 'invented, not a folder');
      const folder = join(blocker, 'data');
      const cause = readCreateFailure(folder);
      const fake = start({}, { DASHCASH_DATA_FOLDER: folder });

      await fake.ready();

      expect(fake.errorBoxes).toEqual([
        {
          title: STARTUP_ERROR_TITLE,
          content: `${cause}\n\nData folder: ${folder}`,
          quitsBefore: 0,
        },
      ]);
      expect(fake.quitCount()).toBe(1);
      expect(fake.windows).toEqual([]);
      expect(fake.ipcHandlers).toEqual([]);
      expect(fake.protocolHandlers).toEqual([]);
    });
  });

  describe('Database', () => {
    // SQLite's message for a file that is not a database (SQLITE_NOTADB).
    const NOT_A_DATABASE = 'file is not a database';

    it('opens dashcash.db in the Data folder when the app is ready, then opens the window', async () => {
      const folder = freshPath('data');
      const database = join(folder, 'dashcash.db');
      const fake = start({}, { DASHCASH_DATA_FOLDER: folder });

      expect(existsSync(database)).toBe(false);

      await fake.ready();

      expect(existsSync(database) && statSync(database).isFile()).toBe(true);
      expect(watch.connections().map((db) => db.location())).toEqual([
        database,
      ]);
      expect(openStates()).toEqual([true]);
      expect(fake.errorBoxes).toEqual([]);
      expect(fake.windows).toHaveLength(1);
    });

    it('closes the Database on will-quit', async () => {
      const fake = start({}, { DASHCASH_DATA_FOLDER: freshPath('data') });
      await fake.ready();

      expect(openStates()).toEqual([true]);

      fake.app.emit('will-quit', { preventDefault: () => undefined });

      expect(openStates()).toEqual([false]);
    });

    it('ends a Database that cannot be opened in the Startup error with its cause, keeps the file, and sets up no handler, protocol or window', async () => {
      const folder = freshPath('data');
      mkdirSync(folder);
      const database = join(folder, 'dashcash.db');
      const content = 'invented, not a SQLite database\n'.repeat(8);
      writeFileSync(database, content);
      const fake = start({}, { DASHCASH_DATA_FOLDER: folder });

      await fake.ready();

      expect(fake.errorBoxes).toEqual([
        {
          title: STARTUP_ERROR_TITLE,
          content: `${NOT_A_DATABASE}\n\nData folder: ${folder}`,
          quitsBefore: 0,
        },
      ]);
      expect(fake.quitCount()).toBe(1);
      expect(fake.startupCalls).toEqual([
        'app.setPath',
        'app.requestSingleInstanceLock',
        'app.enableSandbox',
        'protocol.registerSchemesAsPrivileged',
        'ready',
      ]);
      expect(fake.windows).toEqual([]);
      expect(fake.ipcHandlers).toEqual([]);
      expect(fake.protocolHandlers).toEqual([]);
      expect(readFileSync(database, 'utf8')).toBe(content);
      expect(openStates()).not.toContain(true);
    });
  });

  describe('Single-instance lock', () => {
    it('takes the lock on the Data folder right after setting userData, before the Data folder, the Database or a window', async () => {
      const folder = freshPath('data');
      const fake = start({}, { DASHCASH_DATA_FOLDER: folder });

      expect(fake.lockRequests).toEqual([
        { userData: folder, granted: true, when: 'before-ready' },
      ]);
      expect(fake.startupCalls.slice(0, 2)).toEqual([
        'app.setPath',
        'app.requestSingleInstanceLock',
      ]);
      expect(existsSync(folder)).toBe(false);
      expect(watch.connections()).toEqual([]);
      expect(fake.windows).toEqual([]);

      await fake.ready();

      expect(fake.lockRequests).toHaveLength(1);
      expect(fake.windows).toHaveLength(1);
      expect(fake.quitCount()).toBe(0);
    });

    it('starts while another app holds the lock of another Data folder', async () => {
      const userData = freshPath('user-data');
      const folder = freshPath('data');
      const fake = start(
        { userData, lockedFolders: [userData] },
        { DASHCASH_DATA_FOLDER: folder },
      );

      await fake.ready();

      expect(fake.lockRequests).toEqual([
        { userData: folder, granted: true, when: 'before-ready' },
      ]);
      expect(fake.quitCount()).toBe(0);
      expect(fake.windows).toHaveLength(1);
      expect(isFolder(folder)).toBe(true);
    });

    it.each([
      { case: 'unset', override: false },
      { case: 'an absolute path', override: true },
    ])(
      'stops a second process of the same Data folder at the lock, with DASHCASH_DATA_FOLDER $case: it quits before the Data folder, the Database or a window',
      async ({ override }) => {
        const userData = freshPath('user-data');
        const folder = override ? freshPath('data') : userData;
        const env = override ? { DASHCASH_DATA_FOLDER: folder } : {};
        const beforeLock: StartupCall[] = override ? ['app.setPath'] : [];
        const fake = start({ userData, lockedFolders: [folder] }, env);

        expect(fake.lockRequests).toEqual([
          { userData: folder, granted: false, when: 'before-ready' },
        ]);
        expect(fake.startupCalls).toEqual([
          ...beforeLock,
          'app.requestSingleInstanceLock',
        ]);
        expect(fake.quitCount()).toBe(1);

        await fake.ready();

        expect(fake.startupCalls).toEqual([
          ...beforeLock,
          'app.requestSingleInstanceLock',
          'ready',
        ]);
        expect(fake.quitCount()).toBe(1);
        expect(fake.errorBoxes).toEqual([]);
        expect(existsSync(folder)).toBe(false);
        expect(watch.connections()).toEqual([]);
        expect(fake.windows).toEqual([]);
        expect(fake.ipcHandlers).toEqual([]);
        expect(fake.protocolHandlers).toEqual([]);
      },
    );

    it('restores the minimised main window and focuses it when a second instance starts, without opening another', async () => {
      const fake = start();
      await fake.ready();
      const [window] = fake.windows;
      window?.emitReadyToShow();
      window?.minimize();

      fake.secondInstance();

      expect(window?.isMinimized()).toBe(false);
      expect(window?.isFocused()).toBe(true);
      expect(fake.windows).toHaveLength(1);
      expect(fake.quitCount()).toBe(0);
    });
  });
});
