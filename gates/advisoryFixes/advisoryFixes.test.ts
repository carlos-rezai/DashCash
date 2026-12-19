import { readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { isRecord } from '../../scripts/isRecord/isRecord.ts';

// The Fixed versions: the committed lockfile's packages object holds no entry
// below the Fixed version of an Advisory it fixes. cross-spawn and glob are
// checked at every entry; minimatch along the Dependency path of each named
// dependent whose dependencies name it, at the minimatch Node would load for
// that dependent (its own node_modules, then each enclosing node_modules up to
// the root). A version compares by major, minor and patch as numbers; a
// version that is not plain x.y.z, or a named minimatch the lookup cannot
// find, is below its floor. A package or dependent the lockfile does not hold
// is no offender. Reads only the tracked lockfile: no network, no clock.

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const LOCKFILE = join(ROOT, 'package-lock.json');

type FixedVersion = {
  readonly package: string;
  readonly fixedVersion: string;
  readonly advisories: readonly string[];
  readonly dependents: 'every entry' | readonly string[];
};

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

type Offender = {
  readonly path: string;
  readonly version: string;
  readonly floor: string;
  readonly dependent?: string;
};

const PLAIN_VERSION = /^(\d+)\.(\d+)\.(\d+)$/;

function readPackages(): Record<string, unknown> {
  const lockfile: unknown = JSON.parse(readFileSync(LOCKFILE, 'utf8'));
  const packages = isRecord(lockfile) ? lockfile['packages'] : undefined;
  if (!isRecord(packages)) {
    throw new Error('package-lock.json has no packages object');
  }
  return packages;
}

function versionOf(entry: unknown): string {
  return isRecord(entry) && typeof entry['version'] === 'string'
    ? entry['version']
    : '';
}

// True when the version is plain x.y.z and at least the floor.
function meetsFloor(version: string, floor: string): boolean {
  const actual = PLAIN_VERSION.exec(version);
  const wanted = PLAIN_VERSION.exec(floor);
  if (actual === null || wanted === null) {
    return false;
  }
  for (const part of [1, 2, 3]) {
    const difference = Number(actual[part]) - Number(wanted[part]);
    if (difference !== 0) {
      return difference > 0;
    }
  }
  return true;
}

function endsInPackage(path: string, name: string): boolean {
  return (
    path === `node_modules/${name}` || path.endsWith(`/node_modules/${name}`)
  );
}

// The lockfile path of the package Node would load when the entry at `from`
// requires `name`: `from`'s own node_modules first, then the node_modules of
// each enclosing folder up to the root. Undefined when none holds it.
function resolveFrom(
  packages: Record<string, unknown>,
  from: string,
  name: string,
): string | undefined {
  let folder = from;
  for (;;) {
    if (posix.basename(folder) !== 'node_modules') {
      const candidate =
        folder === '.'
          ? `node_modules/${name}`
          : `${folder}/node_modules/${name}`;
      if (candidate in packages) {
        return candidate;
      }
    }
    if (folder === '.') {
      return undefined;
    }
    folder = posix.dirname(folder);
  }
}

function findOffenders(packages: Record<string, unknown>): Offender[] {
  const offenders: Offender[] = [];
  for (const fixed of FIXED_VERSIONS) {
    const floor = fixed.fixedVersion;
    if (fixed.dependents === 'every entry') {
      for (const [path, entry] of Object.entries(packages)) {
        const version = versionOf(entry);
        if (endsInPackage(path, fixed.package) && !meetsFloor(version, floor)) {
          offenders.push({ path, version, floor });
        }
      }
      continue;
    }
    for (const [dependent, entry] of Object.entries(packages)) {
      const namesPackage =
        isRecord(entry) &&
        isRecord(entry['dependencies']) &&
        fixed.package in entry['dependencies'];
      const isDependent = fixed.dependents.some((name) =>
        endsInPackage(dependent, name),
      );
      if (!isDependent || !namesPackage) {
        continue;
      }
      const path = resolveFrom(packages, dependent, fixed.package);
      const version = path === undefined ? '' : versionOf(packages[path]);
      if (!meetsFloor(version, floor)) {
        offenders.push({
          dependent,
          path: path ?? `${fixed.package} not found`,
          version,
          floor,
        });
      }
    }
  }
  return offenders;
}

describe('advisory fixes', () => {
  it('the committed lockfile holds no entry below the Fixed version of an Advisory', () => {
    expect(findOffenders(readPackages())).toEqual([]);
  });
});
