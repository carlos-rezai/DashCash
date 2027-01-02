import { join } from 'node:path';
import {
  createMainWindow,
  type MainWindow,
  type MainWindowConstructor,
  type WorkArea,
} from '../createMainWindow/createMainWindow.ts';
import {
  registerAppProtocol,
  serveAppProtocol,
  type AppProtocolElectron,
} from '../registerAppProtocol/registerAppProtocol.ts';
import {
  hardenSession,
  type HardenSessionElectron,
} from '../hardenSession/hardenSession.ts';
import { listAppOrigins } from '../matchAppOrigin/matchAppOrigin.ts';
import { enableDebugPort } from '../enableDebugPort/enableDebugPort.ts';
import { openDataFolderDatabase } from '../db/openDataFolderDatabase/openDataFolderDatabase.ts';
import { createAccount } from '../db/createAccount/createAccount.ts';
import { updateAccount } from '../db/updateAccount/updateAccount.ts';
import { deleteAccount } from '../db/deleteAccount/deleteAccount.ts';
import { listAccounts } from '../db/listAccounts/listAccounts.ts';
import { listCategories } from '../db/listCategories/listCategories.ts';
import { createCategory } from '../db/createCategory/createCategory.ts';
import { updateCategory } from '../db/updateCategory/updateCategory.ts';
import { mergeCategory } from '../db/mergeCategory/mergeCategory.ts';
import { listRules } from '../db/listRules/listRules.ts';
import { createRule } from '../db/createRule/createRule.ts';
import { updateRule } from '../db/updateRule/updateRule.ts';
import { deleteRule } from '../db/deleteRule/deleteRule.ts';
import { detectImport } from '../db/detectImport/detectImport.ts';
import { previewImport } from '../db/previewImport/previewImport.ts';
import { commitImport } from '../db/commitImport/commitImport.ts';
import { readUserSettings } from '../db/readUserSettings/readUserSettings.ts';
import { writeUserSettings } from '../db/writeUserSettings/writeUserSettings.ts';
import { getAppInfo } from '../ipc/getAppInfo/getAppInfo.ts';
import {
  registerIpcHandlers,
  type IpcMainElectron,
} from '../ipc/registerIpcHandlers/registerIpcHandlers.ts';
import {
  lockSingleInstance,
  type FocusableWindow,
} from '../lockSingleInstance/lockSingleInstance.ts';
import { readDevServerUrl } from '../readDevServerUrl/readDevServerUrl.ts';
import { resolveDataFolder } from '../resolveDataFolder/resolveDataFolder.ts';
import { showStartupError } from '../showStartupError/showStartupError.ts';

// The Database, as openDataFolderDatabase returns it; node:sqlite is imported
// only in main/db/.
type OpenedDatabase = ReturnType<typeof openDataFolderDatabase>;

type App = HardenSessionElectron['app'] & {
  readonly isPackaged: boolean;
  readonly commandLine: { appendSwitch(name: string, value?: string): void };
  getAppPath(): string;
  getVersion(): string;
  getPath(name: 'userData'): string;
  setPath(name: 'userData', path: string): void;
  whenReady(): Promise<void>;
  enableSandbox(): void;
  requestSingleInstanceLock(): boolean;
  on(
    event: 'window-all-closed' | 'will-quit' | 'second-instance',
    listener: () => void,
  ): unknown;
  quit(): void;
};

type Screen = {
  getPrimaryDisplay(): { workArea: WorkArea };
};

export type ElectronParts<Window extends MainWindow & FocusableWindow> = {
  app: App;
  BrowserWindow: MainWindowConstructor<Window>;
  screen: Screen;
  protocol: AppProtocolElectron['protocol'];
  net: AppProtocolElectron['net'];
  session: HardenSessionElectron['session'];
  ipcMain: IpcMainElectron;
  dialog: { showErrorBox(title: string, content: string): void };
};

// Resolves the Data folder first (a relative override ends in the Startup
// error); opens the Debug port in dev (an invalid port ends in the Startup
// error); takes the Single-instance lock on the Data folder (a second process
// quits here); registers the App protocol's scheme; once the
// app is ready, creates the Data folder, opens and migrates the Database
// (closed on will-quit; a failure ends in the Startup error); once the
// Database is open, serves the App protocol, hardens the session, registers
// the IPC handlers (app:info, settings:read, settings:write, accounts:list,
// accounts:create, accounts:update, accounts:delete, categories:list,
// categories:create, categories:update, categories:merge, rules:list,
// rules:create, rules:update, rules:delete, import:detect, import:preview and
// import:commit, on the opened Database) and opens the main window. Quits when
// the last window closes. Electron's default menu stays.
export function startApp<Window extends MainWindow & FocusableWindow>(
  {
    app,
    BrowserWindow,
    screen,
    protocol,
    net,
    session,
    ipcMain,
    dialog,
  }: ElectronParts<Window>,
  env: Readonly<Record<string, string | undefined>>,
): void {
  const dataFolder = resolveDataFolder(env, app.getPath('userData'));
  if ('cause' in dataFolder) {
    showStartupError(
      dialog,
      app,
      dataFolder.cause,
      env['DASHCASH_DATA_FOLDER'] ?? '',
    );
    return;
  }
  const debugPortFailure = enableDebugPort(app, env);
  if (debugPortFailure !== undefined) {
    showStartupError(dialog, app, debugPortFailure.cause, dataFolder.folder);
    return;
  }
  if (dataFolder.overridden) {
    app.setPath('userData', dataFolder.folder);
  }
  const main: { window?: Window } = {};
  if (!lockSingleInstance(app, () => main.window)) {
    return;
  }
  app.enableSandbox();
  // Settles with the Database once the Data folder exists and it is open and
  // migrated; never after the Startup error, so nothing else starts then.
  const dataFolderReady = new Promise<OpenedDatabase>((resolve) => {
    void app.whenReady().then(() => {
      let database: OpenedDatabase;
      try {
        database = openDataFolderDatabase(dataFolder.folder);
        app.on('will-quit', () => {
          database.close();
        });
      } catch (error) {
        showStartupError(
          dialog,
          app,
          error instanceof Error ? error.message : String(error),
          dataFolder.folder,
        );
        return;
      }
      resolve(database);
    });
  });
  registerAppProtocol(protocol);
  app.on('window-all-closed', () => {
    app.quit();
  });
  void dataFolderReady.then((database) => {
    serveAppProtocol(
      { protocol, net },
      join(app.getAppPath(), 'out', 'renderer'),
    );
    const devServerUrl = readDevServerUrl(app, env);
    const origins = listAppOrigins(devServerUrl);
    hardenSession({ app, session }, origins);
    registerIpcHandlers(
      ipcMain,
      {
        'app:info': () => getAppInfo(app),
        'settings:read': () => readUserSettings(database),
        'settings:write': (request) => {
          writeUserSettings(database, request);
        },
        'accounts:list': () => listAccounts(database),
        'accounts:create': (request) => {
          createAccount(database, request);
        },
        'accounts:update': (request) => {
          updateAccount(database, request);
        },
        'accounts:delete': (request) => {
          deleteAccount(database, request);
        },
        'categories:list': () => listCategories(database),
        'categories:create': (request) => {
          createCategory(database, request);
        },
        'categories:update': (request) => {
          updateCategory(database, request);
        },
        'categories:merge': (request) => {
          mergeCategory(database, request);
        },
        'rules:list': () => listRules(database),
        'rules:create': (request) => {
          createRule(database, request);
        },
        'rules:update': (request) => {
          updateRule(database, request);
        },
        'rules:delete': (request) => {
          deleteRule(database, request);
        },
        'import:detect': (request) => detectImport(database, request),
        'import:preview': (request) => previewImport(database, request),
        'import:commit': (request) => {
          commitImport(database, request);
        },
      },
      origins,
    );
    main.window = createMainWindow(BrowserWindow, {
      devServerUrl,
      workArea: screen.getPrimaryDisplay().workArea,
      preloadPath: join(app.getAppPath(), 'out', 'preload', 'preload.cjs'),
    });
  });
}
