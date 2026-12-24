import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { readLockfilePackages } from '../../scripts/readLockfilePackages/readLockfilePackages.ts';
import { findOffenders, type FixedVersion } from './advisoryFixes.ts';

// The Fixed versions: the committed lockfile's packages object holds no entry
// below the Fixed version of an Advisory it fixes. cross-spawn and glob are
// checked at every entry; minimatch along the Dependency path of each named
// dependent whose dependencies name it, at the minimatch Node would load for
// that dependent (its own node_modules, then each enclosing node_modules up to
// the root). A version compares by major, minor and patch as numbers; a
// version that is not plain x.y.z, or a named minimatch the lookup cannot
// find, is below its Fixed version. A package or dependent the lockfile does
// not hold is no offender. Reads only the tracked lockfile: no network, no
// clock.

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const LOCKFILE = join(ROOT, 'package-lock.json');

const FIXED_VERSIONS: readonly FixedVersion[] = [
  {
    package: 'cross-spawn',
    fixedVersion: '7.1.1',
    advisories: [
      'GHSA-ghv9-86vm-4v8m',
      'GHSA-m6qr-m48x-3xhh',
      'GHSA-w3gc-668g-rf8f',
    ],
    dependents: 'every entry',
  },
  {
    package: 'glob',
    fixedVersion: '14.0.6',
    advisories: ['GHSA-c6wh-w8c3-cv3g', 'GHSA-qxr8-q827-836c'],
    dependents: 'every entry',
  },
  {
    package: 'minimatch',
    fixedVersion: '11.0.8',
    advisories: ['GHSA-c859-jr93-m5j4'],
    dependents: [
      'eslint',
      '@eslint/config-array',
      '@typescript-eslint/typescript-estree',
    ],
  },
];

function readCommittedPackages(): Record<string, unknown> {
  const packages = readLockfilePackages(
    JSON.parse(readFileSync(LOCKFILE, 'utf8')),
  );
  if (packages === undefined) {
    throw new Error('package-lock.json has no packages object');
  }
  return packages;
}

describe('advisory fixes', () => {
  it('the committed lockfile holds no entry below the Fixed version of an Advisory', () => {
    expect(findOffenders(readCommittedPackages(), FIXED_VERSIONS)).toEqual([]);
  });
});

// Every package and Advisory below is invented. LOW is below the Fixed version
// of the samples, HIGH above it.
const FIXED = '5.5.5';
const LOW = '5.5.4';
const HIGH = '5.5.6';

const everyEntry = (name: string, fixedVersion = FIXED): FixedVersion => ({
  package: name,
  fixedVersion,
  advisories: ['GHSA-samp-le00-0001'],
  dependents: 'every entry',
});

const forDependents = (
  name: string,
  ...dependents: readonly string[]
): FixedVersion => ({
  package: name,
  fixedVersion: FIXED,
  advisories: ['GHSA-samp-le00-0002'],
  dependents,
});

// A lockfile entry whose dependencies name the given packages.
const entryNaming = (...names: readonly string[]) => ({
  version: '1.0.0',
  dependencies: Object.fromEntries(names.map((name) => [name, '^5.0.0'])),
});

describe('a version against the Fixed version', () => {
  // Each part decides alone: the parts after it point the other way.
  it.each([
    ['below by major', '4.9.9', FIXED],
    ['below by minor', '5.4.9', FIXED],
    ['below by patch', '5.5.4', FIXED],
    ['below by major as a number', '9.0.0', '10.0.0'],
    ['below by minor as a number', '1.9.0', '1.10.0'],
    ['below by patch as a number', '1.0.9', '1.0.10'],
  ])('finds an entry %s: %s under %s', (_case, version, fixedVersion) => {
    expect(
      findOffenders({ 'node_modules/left-kit': { version } }, [
        everyEntry('left-kit', fixedVersion),
      ]),
    ).toEqual([{ path: 'node_modules/left-kit', version, fixedVersion }]);
  });

  it.each([
    ['at it', '5.5.5', FIXED],
    ['above by major', '6.0.0', FIXED],
    ['above by minor', '5.6.0', FIXED],
    ['above by patch', '5.5.6', FIXED],
    ['above by major as a number', '10.0.0', '9.0.0'],
    ['above by minor as a number', '1.10.0', '1.9.0'],
    ['above by patch as a number', '1.0.10', '1.0.9'],
  ])('passes an entry %s: %s over %s', (_case, version, fixedVersion) => {
    expect(
      findOffenders({ 'node_modules/left-kit': { version } }, [
        everyEntry('left-kit', fixedVersion),
      ]),
    ).toEqual([]);
  });

  // Every number here is far above the Fixed version: only the form fails.
  it.each([
    ['99.0.0-beta.1'],
    ['99.0.0+build'],
    ['v99.0.0'],
    ['99.0'],
    ['99.0.0.0'],
    ['99.x.0'],
    [''],
  ])('finds the version %j, which is not plain x.y.z', (version) => {
    expect(
      findOffenders({ 'node_modules/left-kit': { version } }, [
        everyEntry('left-kit'),
      ]),
    ).toEqual([
      { path: 'node_modules/left-kit', version, fixedVersion: FIXED },
    ]);
  });

  it.each([
    ['has no version', {}],
    ['has a version that is not a string', { version: 99 }],
    ['is not an object', null],
  ])('finds an entry that %s, its version empty', (_case, entry) => {
    expect(
      findOffenders({ 'node_modules/left-kit': entry }, [
        everyEntry('left-kit'),
      ]),
    ).toEqual([
      { path: 'node_modules/left-kit', version: '', fixedVersion: FIXED },
    ]);
  });

  it('finds every entry when the Fixed version itself is not plain x.y.z', () => {
    expect(
      findOffenders({ 'node_modules/left-kit': { version: '99.0.0' } }, [
        everyEntry('left-kit', '5.5'),
      ]),
    ).toEqual([
      { path: 'node_modules/left-kit', version: '99.0.0', fixedVersion: '5.5' },
    ]);
  });
});

describe('a Fixed version for every entry', () => {
  it('finds the root entry and each nested one, in the order of the lockfile', () => {
    expect(
      findOffenders(
        {
          '': { name: 'sample-app', version: '0.0.0' },
          'node_modules/left-kit': { version: LOW },
          'node_modules/tool': { version: '1.0.0' },
          'node_modules/tool/node_modules/left-kit': { version: '4.0.0' },
          'node_modules/other/node_modules/left-kit': { version: HIGH },
          'apps/sample/node_modules/left-kit': { version: '3.0.0' },
        },
        [everyEntry('left-kit')],
      ),
    ).toEqual([
      { path: 'node_modules/left-kit', version: LOW, fixedVersion: FIXED },
      {
        path: 'node_modules/tool/node_modules/left-kit',
        version: '4.0.0',
        fixedVersion: FIXED,
      },
      {
        path: 'apps/sample/node_modules/left-kit',
        version: '3.0.0',
        fixedVersion: FIXED,
      },
    ]);
  });

  it('finds a scoped package at the root and nested', () => {
    expect(
      findOffenders(
        {
          'node_modules/@sample/kit': { version: LOW },
          'node_modules/@sample/tool/node_modules/@sample/kit': {
            version: LOW,
          },
        },
        [everyEntry('@sample/kit')],
      ).map(({ path }) => path),
    ).toEqual([
      'node_modules/@sample/kit',
      'node_modules/@sample/tool/node_modules/@sample/kit',
    ]);
  });

  it.each([
    ['whose name only ends like it', 'node_modules/not-left-kit'],
    [
      'whose name only ends like it, nested',
      'node_modules/tool/node_modules/not-left-kit',
    ],
    ['of the same name in a scope', 'node_modules/@sample/left-kit'],
    ['whose name only starts like it', 'node_modules/left-kit-extra'],
    ['nested in it', 'node_modules/left-kit/node_modules/tool'],
    ['outside any node_modules', 'packages/old_node_modules/left-kit'],
  ])('passes a package %s: %s', (_case, path) => {
    expect(
      findOffenders({ [path]: { version: LOW } }, [everyEntry('left-kit')]),
    ).toEqual([]);
  });

  it('passes a package the lockfile does not hold', () => {
    expect(
      findOffenders({ 'node_modules/tool': { version: LOW } }, [
        everyEntry('left-kit'),
      ]),
    ).toEqual([]);
  });
});

describe('a Fixed version for named dependents', () => {
  const OWN = 'node_modules/outer/node_modules/lint/node_modules/match';
  const ENCLOSING = 'node_modules/outer/node_modules/match';
  const AT_ROOT = 'node_modules/match';
  const DEPENDENT = 'node_modules/outer/node_modules/lint';

  // The copies the dependent does not load are at the other side of the Fixed
  // version, so judging one of them gives the wrong answer.
  it.each([
    ['its own copy', OWN, [ENCLOSING, AT_ROOT]],
    ['the enclosing copy when it has none of its own', ENCLOSING, [AT_ROOT]],
    ['the copy at the root when no nearer one exists', AT_ROOT, []],
  ])('judges the dependent at %s', (_case, loaded, others) => {
    const packagesWith = (version: string, otherVersion: string) => ({
      [DEPENDENT]: entryNaming('match'),
      ...Object.fromEntries(
        others.map((path) => [path, { version: otherVersion }]),
      ),
      [loaded]: { version },
    });
    const fixedVersions = [forDependents('match', 'lint')];

    expect(findOffenders(packagesWith(LOW, HIGH), fixedVersions)).toEqual([
      {
        dependent: DEPENDENT,
        path: loaded,
        version: LOW,
        fixedVersion: FIXED,
      },
    ]);
    expect(findOffenders(packagesWith(HIGH, LOW), fixedVersions)).toEqual([]);
  });

  it('judges each copy of the dependent at the copy it loads', () => {
    expect(
      findOffenders(
        {
          'apps/sample/node_modules/lint': entryNaming('match'),
          'apps/sample/node_modules/match': { version: LOW },
          'node_modules/lint': entryNaming('match'),
          'node_modules/match': { version: HIGH },
          'node_modules/tool/node_modules/lint': entryNaming('match'),
          'node_modules/tool/node_modules/lint/node_modules/match': {
            version: '4.0.0',
          },
        },
        [forDependents('match', 'lint')],
      ),
    ).toEqual([
      {
        dependent: 'apps/sample/node_modules/lint',
        path: 'apps/sample/node_modules/match',
        version: LOW,
        fixedVersion: FIXED,
      },
      {
        dependent: 'node_modules/tool/node_modules/lint',
        path: 'node_modules/tool/node_modules/lint/node_modules/match',
        version: '4.0.0',
        fixedVersion: FIXED,
      },
    ]);
  });

  it('judges a scoped dependent of a scoped package', () => {
    expect(
      findOffenders(
        {
          'node_modules/@sample/config': entryNaming('@sample/match'),
          'node_modules/@sample/match': { version: LOW },
        },
        [forDependents('@sample/match', '@sample/config')],
      ),
    ).toEqual([
      {
        dependent: 'node_modules/@sample/config',
        path: 'node_modules/@sample/match',
        version: LOW,
        fixedVersion: FIXED,
      },
    ]);
  });

  it('judges every one of the named dependents', () => {
    expect(
      findOffenders(
        {
          'node_modules/lint': entryNaming('match'),
          'node_modules/config': entryNaming('match'),
          'node_modules/match': { version: LOW },
        },
        [forDependents('match', 'lint', 'config')],
      ).map(({ dependent }) => dependent),
    ).toEqual(['node_modules/lint', 'node_modules/config']);
  });

  // Node never looks in a node_modules directly inside another.
  it('never loads a copy from a node_modules directly inside another', () => {
    expect(
      findOffenders(
        {
          'node_modules/lint': entryNaming('match'),
          'node_modules/node_modules/match': { version: HIGH },
          'node_modules/match': { version: LOW },
        },
        [forDependents('match', 'lint')],
      ).map(({ path }) => path),
    ).toEqual(['node_modules/match']);
  });

  it('finds a dependent whose named package no lookup reaches', () => {
    expect(
      findOffenders(
        {
          'node_modules/lint': entryNaming('match'),
          'node_modules/tool/node_modules/match': { version: HIGH },
        },
        [forDependents('match', 'lint')],
      ),
    ).toEqual([
      {
        dependent: 'node_modules/lint',
        path: 'match not found',
        version: '',
        fixedVersion: FIXED,
      },
    ]);
  });

  it.each([
    ['names only other packages', entryNaming('other')],
    ['has no dependencies', { version: '1.0.0' }],
    ['is not an object', null],
  ])('passes a dependent that %s', (_case, entry) => {
    expect(
      findOffenders(
        { 'node_modules/lint': entry, 'node_modules/match': { version: LOW } },
        [forDependents('match', 'lint')],
      ),
    ).toEqual([]);
  });

  it('passes a dependent the lockfile does not hold', () => {
    expect(
      findOffenders({ 'node_modules/match': { version: LOW } }, [
        forDependents('match', 'lint'),
      ]),
    ).toEqual([]);
  });

  it.each([
    ['node_modules/not-lint'],
    ['node_modules/@sample/lint'],
    ['node_modules/lint-extra'],
  ])('passes %s, whose name is only like that of the dependent', (path) => {
    expect(
      findOffenders(
        {
          [path]: entryNaming('match'),
          'node_modules/match': { version: LOW },
        },
        [forDependents('match', 'lint')],
      ),
    ).toEqual([]);
  });
});

describe('several Fixed versions', () => {
  it('finds the offenders of each, in the order of the list', () => {
    expect(
      findOffenders(
        {
          'node_modules/lint': entryNaming('match'),
          'node_modules/match': { version: LOW },
          'node_modules/right-kit': { version: '1.9.0' },
          'node_modules/left-kit': { version: LOW },
        },
        [
          everyEntry('left-kit'),
          forDependents('match', 'lint'),
          everyEntry('right-kit', '1.10.0'),
        ],
      ),
    ).toEqual([
      { path: 'node_modules/left-kit', version: LOW, fixedVersion: FIXED },
      {
        dependent: 'node_modules/lint',
        path: 'node_modules/match',
        version: LOW,
        fixedVersion: FIXED,
      },
      {
        path: 'node_modules/right-kit',
        version: '1.9.0',
        fixedVersion: '1.10.0',
      },
    ]);
  });
});
