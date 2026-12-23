import { posix } from 'node:path';
import { isRecord } from '../../scripts/isRecord/isRecord.ts';

export type FixedVersion = {
  readonly package: string;
  readonly fixedVersion: string;
  readonly advisories: readonly string[];
  readonly dependents: 'every entry' | readonly string[];
};

type Offender = {
  readonly path: string;
  readonly version: string;
  readonly fixedVersion: string;
  readonly dependent?: string;
};

const PLAIN_VERSION = /^(\d+)\.(\d+)\.(\d+)$/;

function versionOf(entry: unknown): string {
  return isRecord(entry) && typeof entry['version'] === 'string'
    ? entry['version']
    : '';
}

// True when the version is plain x.y.z and at least the Fixed version.
function meetsFixedVersion(version: string, fixedVersion: string): boolean {
  const actual = PLAIN_VERSION.exec(version);
  const wanted = PLAIN_VERSION.exec(fixedVersion);
  if (actual === null || wanted === null) {
    return false;
  }
  // The first of major, minor and patch that differs decides.
  const difference = [1, 2, 3]
    .map((part) => Number(actual[part]) - Number(wanted[part]))
    .find((gap) => gap !== 0);
  return (difference ?? 0) >= 0;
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

export function findOffenders(
  packages: Record<string, unknown>,
  fixedVersions: readonly FixedVersion[],
): Offender[] {
  const offenders: Offender[] = [];
  for (const fixed of fixedVersions) {
    const { fixedVersion } = fixed;
    if (fixed.dependents === 'every entry') {
      for (const [path, entry] of Object.entries(packages)) {
        const version = versionOf(entry);
        if (
          endsInPackage(path, fixed.package) &&
          !meetsFixedVersion(version, fixedVersion)
        ) {
          offenders.push({ path, version, fixedVersion });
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
      // No entry is at a "not found" path, so its version is empty.
      const path =
        resolveFrom(packages, dependent, fixed.package) ??
        `${fixed.package} not found`;
      const version = versionOf(packages[path]);
      if (!meetsFixedVersion(version, fixedVersion)) {
        offenders.push({ dependent, path, version, fixedVersion });
      }
    }
  }
  return offenders;
}
