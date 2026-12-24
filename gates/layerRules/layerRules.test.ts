import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cruise } from 'dependency-cruiser';
import type { ICruiseResult } from 'dependency-cruiser';
import extractDepcruiseOptions from 'dependency-cruiser/config-utl/extract-depcruise-options';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { runNpmScript } from '../../scripts/test-support/runNpmScript/runNpmScript.ts';

// The dependency-cruiser config: the workspace boundaries, test-support/, the
// renderer's Layer rules (the Layer ladder, the feature module's single entry
// point, and the shared folders beside the ladder), import cycles, and imports
// that do not resolve, which no other rule can judge. Every case is a small copy
// of the repository's folders in a temporary folder, cruised from its own root
// with the real config.

type Tree = Record<string, string>;

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const CONFIG = join(ROOT, '.dependency-cruiser.js');

// The folders lint:deps cruises. A tree passes the ones it has.
const CRUISED_FOLDERS = ['apps', 'packages', 'scripts', 'e2e', 'gates'];

// Invented npm packages live in the tree's own node_modules and are declared
// in its package.json, so they resolve as real npm dependencies.
const NPM_PACKAGES = ['electron', 'left-pad'];

const TREE_BASE: Tree = {
  'package.json': JSON.stringify({
    name: 'tree',
    private: true,
    type: 'module',
    dependencies: Object.fromEntries(
      NPM_PACKAGES.map((name) => [name, '1.0.0']),
    ),
  }),
  ...Object.fromEntries(
    NPM_PACKAGES.flatMap((name) => [
      [
        `node_modules/${name}/package.json`,
        JSON.stringify({ name, version: '1.0.0', main: 'index.js' }),
      ],
      [`node_modules/${name}/index.js`, 'export const value = 1;\n'],
    ]),
  ),
};

const RENDERER_DIR = 'apps/desktop/src/renderer';

type Layer = {
  name: string;
  // A file of the layer that imports.
  file: string;
  // A file of the layer that is imported. For features/ it is the feature
  // module's index.ts, the only file reachable from outside the module.
  entry: string;
};

const TOKENS_LAYER: Layer = {
  name: 'tokens',
  file: `${RENDERER_DIR}/tokens/colors/colors.ts`,
  entry: `${RENDERER_DIR}/tokens/spacing/spacing.ts`,
};
const PRIMITIVES_LAYER: Layer = {
  name: 'primitives',
  file: `${RENDERER_DIR}/primitives/Button/Button.tsx`,
  entry: `${RENDERER_DIR}/primitives/Icon/Icon.tsx`,
};
const COMPONENTS_LAYER: Layer = {
  name: 'components',
  file: `${RENDERER_DIR}/components/Meter/Meter.tsx`,
  entry: `${RENDERER_DIR}/components/Card/Card.tsx`,
};
const FEATURES_LAYER: Layer = {
  name: 'features',
  file: `${RENDERER_DIR}/features/import/ImportPanel/ImportPanel.tsx`,
  entry: `${RENDERER_DIR}/features/accounts/index.ts`,
};
const LAYOUTS_LAYER: Layer = {
  name: 'layouts',
  file: `${RENDERER_DIR}/layouts/MainLayout/MainLayout.tsx`,
  entry: `${RENDERER_DIR}/layouts/SideLayout/SideLayout.tsx`,
};
const PAGES_LAYER: Layer = {
  name: 'pages',
  file: `${RENDERER_DIR}/pages/ImportPage/ImportPage.tsx`,
  entry: `${RENDERER_DIR}/pages/AccountsPage/AccountsPage.tsx`,
};
const APP_LAYER: Layer = {
  name: 'App',
  file: `${RENDERER_DIR}/App/App.tsx`,
  entry: `${RENDERER_DIR}/App/router/router.ts`,
};

// The Layer ladder, bottom to top.
const LADDER: Layer[] = [
  TOKENS_LAYER,
  PRIMITIVES_LAYER,
  COMPONENTS_LAYER,
  FEATURES_LAYER,
  LAYOUTS_LAYER,
  PAGES_LAYER,
  APP_LAYER,
];

const TOKENS = TOKENS_LAYER.entry;

// Every ladder Layer above tokens/.
const ABOVE_TOKENS = LADDER.slice(1);

// The shared folders beside the ladder, one file each.
const RENDERER_FILE = `${RENDERER_DIR}/api/listAccounts/listAccounts.ts`;
const API = RENDERER_FILE;
const SHARED: { name: string; file: string }[] = [
  { name: 'api', file: API },
  { name: 'hooks', file: `${RENDERER_DIR}/hooks/useAccounts/useAccounts.ts` },
  { name: 'utils', file: `${RENDERER_DIR}/utils/formatDate/formatDate.ts` },
  { name: 'types', file: `${RENDERER_DIR}/types/account/account.ts` },
  { name: 'assets', file: `${RENDERER_DIR}/assets/icons/icons.ts` },
  {
    name: 'styles',
    file: `${RENDERER_DIR}/styles/globalStyles/globalStyles.ts`,
  },
];

const CONTRACT = 'packages/contract/src/channels/channels.ts';
const DOMAIN = 'packages/domain/src/money/addCents/addCents.ts';
const DOMAIN_SIBLING = 'packages/domain/src/money/formatCents/formatCents.ts';
const MAIN = 'apps/desktop/src/main/ipc/registerHandlers/registerHandlers.ts';
const PRELOAD = 'apps/desktop/src/preload/exposeContract/exposeContract.ts';
const RENDERER_TEST_SUPPORT =
  'apps/desktop/src/renderer/test-support/fakeBridge/fakeBridge.ts';
const GATE = 'gates/someGate/someGate.ts';
const GATE_TEST_SUPPORT = 'gates/test-support/someHelper/someHelper.ts';

const FEATURE_ENTRY = `${RENDERER_DIR}/features/accounts/index.ts`;
const FEATURE_INNER = `${RENDERER_DIR}/features/accounts/AccountList/AccountList.tsx`;
const FEATURE_INNER_SIBLING = `${RENDERER_DIR}/features/accounts/api/listAccountRows/listAccountRows.ts`;
const FEATURE_NESTED_INDEX = `${RENDERER_DIR}/features/accounts/AccountList/index.ts`;
const OTHER_FEATURE = FEATURES_LAYER.file;
const PAGE = PAGES_LAYER.file;

// An import of `target` written from `from`, as the code in `from` would
// spell it: a relative path without the file extension for a repository
// file, the bare name otherwise.
function importOf(from: string, target: string): string {
  const specifier = target.includes('/')
    ? relativeSpecifier(from, target)
    : target;
  return `import * as imported from '${specifier}';\n\nexport const value = imported;\n`;
}

function relativeSpecifier(from: string, target: string): string {
  const fromParts = dirname(from).split('/');
  const targetParts = target.replace(/\.tsx?$/, '').split('/');
  let shared = 0;
  while (
    shared < fromParts.length &&
    shared < targetParts.length - 1 &&
    fromParts[shared] === targetParts[shared]
  ) {
    shared += 1;
  }
  const up = fromParts.slice(shared).map(() => '..');
  const relative = [...up, ...targetParts.slice(shared)].join('/');
  return relative.startsWith('.') ? relative : `./${relative}`;
}

const LEAF = 'export const value = 1;\n';

// A tree with `from` importing each of `targets`; every repository file a
// target names is written as a leaf that imports nothing.
function importTree(from: string, ...targets: string[]): Tree {
  const tree: Tree = {
    [from]: targets.map((target) => importOf(from, target)).join('\n'),
  };
  for (const target of targets) {
    if (target.includes('/')) {
      tree[target] = LEAF;
    }
  }
  return tree;
}

function writeTree(root: string, tree: Tree): void {
  for (const [file, content] of Object.entries({ ...TREE_BASE, ...tree })) {
    const path = join(root, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }
}

let root: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'dashcash-layer-rules-'));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

async function cruiseTree(tree: Tree): Promise<ICruiseResult> {
  writeTree(root, tree);
  const folders = CRUISED_FOLDERS.filter((folder) =>
    Object.keys(tree).some((file) => file.startsWith(`${folder}/`)),
  );
  const options = await extractDepcruiseOptions(CONFIG);
  const { output } = await cruise(folders, {
    ...options,
    baseDir: root,
    validate: true,
  });
  if (typeof output === 'string') {
    throw new Error(`expected a cruise result, got: ${output}`);
  }
  // A case proves nothing unless its imports resolve to the tree's files.
  const unresolved = output.modules.flatMap((module) =>
    module.dependencies
      .filter((dependency) => dependency.couldNotResolve)
      .map((dependency) => `${module.source} -> ${dependency.module}`),
  );
  expect(unresolved, 'unresolved imports in the tree').toEqual([]);
  return output;
}

async function expectAllowed(tree: Tree): Promise<void> {
  const { summary } = await cruiseTree(tree);

  expect(
    summary.violations.map(
      (violation) =>
        `${violation.rule.name}: ${violation.from} -> ${violation.to}`,
    ),
  ).toEqual([]);
}

// Forbidden means: an error on the import of each target from `from`, which
// fails the gate.
async function expectForbidden(
  tree: Tree,
  from: string,
  ...targets: string[]
): Promise<void> {
  const { summary } = await cruiseTree(tree);
  const flagged = summary.violations
    .filter(
      (violation) =>
        violation.from === from && violation.rule.severity === 'error',
    )
    .map((violation) => violation.to);

  expect(
    targets.filter((target) => !flagged.includes(target)),
    `imports from ${from} without an error`,
  ).toEqual([]);
}

// Forbidden means: an error on the importing file, which fails the gate.
async function expectErrorFrom(tree: Tree, from: string): Promise<void> {
  const { summary } = await cruiseTree(tree);

  expect(
    summary.violations
      .filter((violation) => violation.from === from)
      .map((violation) => violation.rule.severity),
  ).toContain('error');
}

function runScript(
  name: string,
  cwd: string,
): { status: number | null; output: string } {
  const { status, output } = runNpmScript(name, cwd, { rootBin: true });
  return { status, output };
}

describe('dependency-cruiser config', { timeout: 60_000 }, () => {
  describe('packages/domain imports nothing outside itself', () => {
    it('allows a domain import of another domain module', async () => {
      await expectAllowed(importTree(DOMAIN, DOMAIN_SIBLING));
    });

    it('forbids a domain import of another workspace', async () => {
      await expectErrorFrom(importTree(DOMAIN, CONTRACT), DOMAIN);
    });

    it('forbids a domain import of an npm package', async () => {
      await expectErrorFrom(importTree(DOMAIN, 'left-pad'), DOMAIN);
    });

    it('forbids a domain import of a Node built-in', async () => {
      await expectErrorFrom(importTree(DOMAIN, 'node:fs'), DOMAIN);
    });
  });

  describe('packages/contract imports only packages/domain', () => {
    it('allows a contract import of the domain', async () => {
      await expectAllowed(importTree(CONTRACT, DOMAIN));
    });

    it('forbids a contract import of the main process', async () => {
      await expectErrorFrom(importTree(CONTRACT, MAIN), CONTRACT);
    });

    it('forbids a contract import of an npm package', async () => {
      await expectErrorFrom(importTree(CONTRACT, 'left-pad'), CONTRACT);
    });

    it('forbids a contract import of a Node built-in', async () => {
      await expectErrorFrom(importTree(CONTRACT, 'node:fs'), CONTRACT);
    });
  });

  describe('the renderer stays out of Node, Electron, main and preload', () => {
    it('allows a renderer import of the contract and an npm package', async () => {
      await expectAllowed(importTree(RENDERER_FILE, CONTRACT, 'left-pad'));
    });

    it('allows a renderer import of packages/domain', async () => {
      await expectAllowed(importTree(RENDERER_FILE, DOMAIN));
    });

    it('forbids a renderer import of a Node built-in', async () => {
      await expectErrorFrom(
        importTree(RENDERER_FILE, 'node:fs'),
        RENDERER_FILE,
      );
    });

    it('forbids a renderer import of electron', async () => {
      await expectErrorFrom(
        importTree(RENDERER_FILE, 'electron'),
        RENDERER_FILE,
      );
    });

    it('forbids a renderer import of main/', async () => {
      await expectErrorFrom(importTree(RENDERER_FILE, MAIN), RENDERER_FILE);
    });

    it('forbids a renderer import of preload/', async () => {
      await expectErrorFrom(importTree(RENDERER_FILE, PRELOAD), RENDERER_FILE);
    });
  });

  describe('the preload imports only electron and the contract', () => {
    it('allows a preload import of electron and the contract', async () => {
      await expectAllowed(importTree(PRELOAD, 'electron', CONTRACT));
    });

    it('forbids a preload import of main/', async () => {
      await expectErrorFrom(importTree(PRELOAD, MAIN), PRELOAD);
    });

    it('forbids a preload import of a Node built-in', async () => {
      await expectErrorFrom(importTree(PRELOAD, 'node:fs'), PRELOAD);
    });

    it('forbids a preload import of another npm package', async () => {
      await expectErrorFrom(importTree(PRELOAD, 'left-pad'), PRELOAD);
    });
  });

  describe('only main/db/ imports node:sqlite', () => {
    it.each([
      [
        'a main/db/ file',
        'apps/desktop/src/main/db/openDatabase/openDatabase.ts',
      ],
      [
        'a main/db/ test',
        'apps/desktop/src/main/db/migrateDatabase/migrateDatabase.test.ts',
      ],
    ])('allows %s to import node:sqlite', async (_kind, from) => {
      await expectAllowed(importTree(from, 'node:sqlite'));
    });

    it.each([
      ['a main file outside main/db/', MAIN],
      [
        'a main test outside main/db/',
        'apps/desktop/src/main/startApp/startApp.test.ts',
      ],
      ['the renderer', RENDERER_FILE],
      ['the preload', PRELOAD],
      ['an e2e/ file', 'e2e/start-app.spec.ts'],
    ])('forbids %s to import node:sqlite', async (_kind, from) => {
      await expectForbidden(
        importTree(from, 'node:sqlite'),
        from,
        'node:sqlite',
      );
    });
  });

  describe('test-support/ is imported only by tests', () => {
    it.each([
      ['a test', 'apps/desktop/src/renderer/components/Meter/Meter.test.tsx'],
      [
        'a story',
        'apps/desktop/src/renderer/components/Meter/Meter.stories.tsx',
      ],
      [
        'a test-support/ file',
        'apps/desktop/src/renderer/test-support/renderWithBridge/renderWithBridge.ts',
      ],
      ['an e2e/ file', 'e2e/import-csv.spec.ts'],
    ])('allows %s to import test-support/', async (_kind, from) => {
      await expectAllowed(importTree(from, RENDERER_TEST_SUPPORT));
    });

    it('allows a domain test to import the domain test-support/', async () => {
      await expectAllowed(
        importTree(
          'packages/domain/src/money/addCents/addCents.test.ts',
          'packages/domain/src/test-support/seedCents/seedCents.ts',
        ),
      );
    });

    it('forbids a Shipping code file in the renderer to import test-support/', async () => {
      const from = 'apps/desktop/src/renderer/components/Meter/Meter.tsx';

      await expectErrorFrom(importTree(from, RENDERER_TEST_SUPPORT), from);
    });

    it('forbids a Shipping code file in the domain to import test-support/', async () => {
      await expectErrorFrom(
        importTree(
          DOMAIN,
          'packages/domain/src/test-support/seedCents/seedCents.ts',
        ),
        DOMAIN,
      );
    });

    it('allows a gates/ test to import the gates/ test-support/', async () => {
      await expectAllowed(
        importTree('gates/someGate/someGate.test.ts', GATE_TEST_SUPPORT),
      );
    });

    it('forbids a Shipping code file in gates/ to import test-support/', async () => {
      await expectErrorFrom(importTree(GATE, GATE_TEST_SUPPORT), GATE);
    });
  });
  describe('the renderer Layer rules', () => {
    describe('the Layer ladder imports only downwards', () => {
      it.each(
        LADDER.slice(1).map((layer, index) => ({
          name: layer.name,
          layer,
          below: LADDER.slice(0, index + 1),
        })),
      )(
        'allows $name to import every layer below it',
        async ({ layer, below }) => {
          await expectAllowed(
            importTree(layer.file, ...below.map((lower) => lower.entry)),
          );
        },
      );

      it.each(LADDER.map((layer) => ({ name: layer.name, layer })))(
        'allows $name to import its own layer',
        async ({ layer }) => {
          await expectAllowed(importTree(layer.file, layer.entry));
        },
      );

      it.each(
        LADDER.slice(0, -1).map((layer, index) => ({
          name: layer.name,
          layer,
          above: LADDER.slice(index + 1),
        })),
      )(
        'forbids $name to import every layer above it',
        async ({ layer, above }) => {
          const targets = above.map((higher) => higher.entry);

          await expectForbidden(
            importTree(layer.file, ...targets),
            layer.file,
            ...targets,
          );
        },
      );
    });

    describe('a feature module is reachable only through its index.ts', () => {
      it('allows another feature module to import its index.ts', async () => {
        await expectAllowed(importTree(OTHER_FEATURE, FEATURE_ENTRY));
      });

      it('allows a page to import its index.ts', async () => {
        await expectAllowed(importTree(PAGE, FEATURE_ENTRY));
      });

      it('allows files inside the feature module to import each other', async () => {
        await expectAllowed({
          ...importTree(FEATURE_ENTRY, FEATURE_INNER),
          ...importTree(FEATURE_INNER, FEATURE_INNER_SIBLING),
        });
      });

      it.each([
        ['another feature module', OTHER_FEATURE],
        ['a page', PAGE],
      ])('forbids %s to import a file inside it', async (_kind, from) => {
        await expectForbidden(
          importTree(from, FEATURE_INNER, FEATURE_INNER_SIBLING),
          from,
          FEATURE_INNER,
          FEATURE_INNER_SIBLING,
        );
      });

      it('forbids another feature module to import an index.ts nested inside it', async () => {
        await expectForbidden(
          importTree(OTHER_FEATURE, FEATURE_NESTED_INDEX),
          OTHER_FEATURE,
          FEATURE_NESTED_INDEX,
        );
      });
    });

    describe('the shared folders sit beside the ladder', () => {
      it.each(LADDER.map((layer) => ({ name: layer.name, layer })))(
        'allows $name to import every shared folder',
        async ({ layer }) => {
          await expectAllowed(
            importTree(layer.file, ...SHARED.map((folder) => folder.file)),
          );
        },
      );

      it.each(SHARED.map((folder) => ({ name: folder.name, folder })))(
        'allows $name to import the other shared folders, tokens/, the contract and the domain',
        async ({ folder }) => {
          const others = SHARED.filter((other) => other !== folder).map(
            (other) => other.file,
          );

          await expectAllowed(
            importTree(folder.file, ...others, TOKENS, CONTRACT, DOMAIN),
          );
        },
      );

      it.each(SHARED.map((folder) => ({ name: folder.name, folder })))(
        'forbids $name to import any ladder layer above tokens/',
        async ({ folder }) => {
          const targets = ABOVE_TOKENS.map((layer) => layer.entry);

          await expectForbidden(
            importTree(folder.file, ...targets),
            folder.file,
            ...targets,
          );
        },
      );
    });
  });

  // No other rule covers these modules' imports of each other, and each case
  // expects the violations it names and no others, so a failure comes from the
  // cycle.
  describe('no module imports itself back, directly or through others', () => {
    const MAIN_SECOND = 'apps/desktop/src/main/ipc/readRequest/readRequest.ts';
    const MAIN_THIRD = 'apps/desktop/src/main/ipc/sendReply/sendReply.ts';

    // Each module imports the next one; the way back is the import of the
    // first module from the last.
    const CHAINS = [
      { kind: 'two modules', chain: [MAIN, MAIN_SECOND], write: importOf },
      {
        kind: 'three modules',
        chain: [MAIN, MAIN_SECOND, MAIN_THIRD],
        write: importOf,
      },
      {
        kind: 'two modules with type-only imports',
        chain: [MAIN, MAIN_SECOND],
        write: typeImportOf,
      },
      {
        kind: 'two tests',
        chain: [MAIN, MAIN_SECOND].map((file) =>
          file.replace(/\.ts$/, '.test.ts'),
        ),
        write: importOf,
      },
      {
        kind: 'two gates/ modules',
        chain: [GATE, 'gates/otherGate/otherGate.ts'],
        write: importOf,
      },
    ];

    function typeImportOf(from: string, target: string): string {
      return `import type * as imported from '${relativeSpecifier(from, target)}';\n\nexport type Value = typeof imported;\n`;
    }

    function chainTree(
      chain: string[],
      write: typeof importOf,
      last: string,
    ): Tree {
      return Object.fromEntries(
        chain.map((file, index) => {
          const next = chain[index + 1];
          return [file, next === undefined ? last : write(file, next)];
        }),
      );
    }

    it.each(CHAINS)('forbids a cycle of $kind', async ({ chain, write }) => {
      const [first = '', last = ''] = [chain[0], chain.at(-1)];

      const { summary } = await cruiseTree(
        chainTree(chain, write, write(last, first)),
      );

      expect(
        summary.violations.map((violation) => ({
          rule: violation.rule.name,
          severity: violation.rule.severity,
          modules: violation.cycle?.map((module) => module.name).sort(),
        })),
      ).toEqual([
        {
          rule: 'no-circular',
          severity: 'error',
          modules: [...chain].sort(),
        },
      ]);
    });

    it.each(CHAINS)(
      'allows $kind without the way back',
      async ({ chain, write }) => {
        await expectAllowed(chainTree(chain, write, LEAF));
      },
    );
  });

  describe('the App build in apps/desktop/out/ is not cruised', () => {
    it('leaves out every file under apps/desktop/out/ and cruises the source', async () => {
      const builtMain = 'apps/desktop/out/main/main.js';
      const builtChunk = 'apps/desktop/out/main/chunk.js';

      const { modules } = await cruiseTree({
        ...importTree(builtMain, builtChunk),
        [MAIN]: LEAF,
      });
      const sources = modules.map((module) => module.source);

      expect(sources, 'the source file beside the build').toContain(MAIN);
      expect(
        sources.filter((source) => source.startsWith('apps/desktop/out/')),
      ).toEqual([]);
    });
  });

  describe('lint:deps', () => {
    function writeGateTree(tree: Tree): void {
      writeTree(root, {
        'apps/desktop/src/main/ipc/registerHandlers/registerHandlers.ts': LEAF,
        'packages/domain/src/money/addCents/addCents.ts': LEAF,
        'scripts/checkSomething/checkSomething.ts': LEAF,
        'e2e/import-csv.spec.ts': LEAF,
        [GATE]: LEAF,
        ...tree,
      });
      copyFileSync(CONFIG, join(root, '.dependency-cruiser.js'));
    }

    it('fails on a tree with an import up the ladder', () => {
      writeGateTree(importTree(PRIMITIVES_LAYER.file, PAGES_LAYER.entry));

      const result = runScript('lint:deps', root);

      expect(result.status, result.output).not.toBe(0);
    });

    it('fails on a tree with an import inside another feature module', () => {
      writeGateTree(importTree(OTHER_FEATURE, FEATURE_INNER));

      const result = runScript('lint:deps', root);

      expect(result.status, result.output).not.toBe(0);
    });

    it('fails on a tree with a forbidden import', () => {
      writeGateTree(importTree(DOMAIN, 'node:fs'));

      const result = runScript('lint:deps', root);

      expect(result.status, result.output).not.toBe(0);
    });

    it('passes on a tree without forbidden imports', () => {
      writeGateTree(importTree(DOMAIN, DOMAIN_SIBLING));

      const result = runScript('lint:deps', root);

      expect(result.status, result.output).toBe(0);
    });

    it('passes on a tree that keeps to the ladder', () => {
      writeGateTree(
        importTree(PAGE, FEATURE_ENTRY, PRIMITIVES_LAYER.entry, API),
      );

      const result = runScript('lint:deps', root);

      expect(result.status, result.output).toBe(0);
    });

    // An import that does not resolve is an error of its own: no other rule can
    // judge it. No other rule covers these importers' imports, so a failure
    // comes from this one.
    describe('an import it cannot resolve', () => {
      const RULE = 'not-to-unresolvable';
      const MISSING_FILE =
        'apps/desktop/src/main/ipc/missingHandler/missingHandler.ts';
      const IMPORTERS = [
        { importer: 'a Shipping code file', from: MAIN },
        { importer: 'a test', from: MAIN.replace(/\.ts$/, '.test.ts') },
        { importer: 'a gates/ module', from: GATE },
      ];

      it.each(IMPORTERS)(
        'fails on a tree where $importer imports a file that does not exist',
        ({ from }) => {
          writeGateTree({ [from]: importOf(from, MISSING_FILE) });

          const result = runScript('lint:deps', root);

          expect(result.status, result.output).not.toBe(0);
          expect(result.output).toContain(RULE);
        },
      );

      it.each(IMPORTERS)(
        'fails on a tree where $importer imports a package that is not installed',
        ({ from }) => {
          writeGateTree({ [from]: importOf(from, 'not-installed') });

          const result = runScript('lint:deps', root);

          expect(result.status, result.output).not.toBe(0);
          expect(result.output).toContain(RULE);
        },
      );

      it('fails once conditionNames is removed from the config', () => {
        // Like vitest, the package has an entry point only under a condition.
        const conditional = 'conditional';
        writeGateTree({
          [`node_modules/${conditional}/package.json`]: JSON.stringify({
            name: conditional,
            version: '1.0.0',
            exports: { '.': { import: './index.js' } },
          }),
          [`node_modules/${conditional}/index.js`]: LEAF,
          [MAIN]: importOf(MAIN, conditional),
        });
        const realConfig = readFileSync(CONFIG, 'utf8');
        const withoutConditionNames = realConfig.replace(
          /^ *conditionNames: \[[^\]]*\],\r?\n/m,
          '',
        );
        expect(
          withoutConditionNames,
          'no conditionNames to remove from the config',
        ).not.toBe(realConfig);

        const withRealConfig = runScript('lint:deps', root);
        writeFileSync(
          join(root, '.dependency-cruiser.js'),
          withoutConditionNames,
        );
        const result = runScript('lint:deps', root);

        expect(withRealConfig.status, withRealConfig.output).toBe(0);
        expect(result.status, result.output).not.toBe(0);
        expect(result.output).toContain(RULE);
      });
    });

    // The workspaces the way npm links them: node_modules/@dashcash/<name> is
    // a link to packages/<name>, whose manifest names the entry points. The
    // domain's exports map is the real one.
    function linkWorkspaces(): void {
      const manifests: Record<string, object> = {
        domain: {
          name: '@dashcash/domain',
          version: '0.0.0',
          type: 'module',
          exports: { './*': './src/*.ts' },
        },
        contract: {
          name: '@dashcash/contract',
          version: '0.0.0',
          type: 'module',
          main: './src/channels/channels.ts',
          exports: { '.': './src/channels/channels.ts' },
        },
      };
      mkdirSync(join(root, 'node_modules/@dashcash'), { recursive: true });
      for (const [name, manifest] of Object.entries(manifests)) {
        mkdirSync(join(root, `packages/${name}`), { recursive: true });
        writeFileSync(
          join(root, `packages/${name}/package.json`),
          JSON.stringify(manifest),
        );
        symlinkSync(
          join(root, `packages/${name}`),
          join(root, `node_modules/@dashcash/${name}`),
          'junction',
        );
      }
    }

    // An import by package name, as the code would spell it.
    function importByName(specifier: string): string {
      return `import * as imported from '${specifier}';\n\nexport const value = imported;\n`;
    }

    it('passes on a tree where packages/contract imports the domain by name', () => {
      writeGateTree({
        [CONTRACT]: importByName('@dashcash/domain/money/addCents/addCents'),
      });
      linkWorkspaces();

      const result = runScript('lint:deps', root);

      expect(result.status, result.output).toBe(0);
    });

    it('passes on a tree where packages/domain imports itself by name', () => {
      writeGateTree({
        [DOMAIN]: importByName(
          '@dashcash/domain/money/formatCents/formatCents',
        ),
        [DOMAIN_SIBLING]: LEAF,
      });
      linkWorkspaces();

      const result = runScript('lint:deps', root);

      expect(result.status, result.output).toBe(0);
    });

    it('passes lint:deps on the repository', () => {
      const result = runScript('lint:deps', ROOT);

      expect(result.status, result.output).toBe(0);
    });
  });
});
