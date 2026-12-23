import { isRecord } from '../isRecord/isRecord.ts';

// Returns the lockfile's packages object, or undefined when the lockfile or
// its packages is not a plain object.
export function readLockfilePackages(
  lockfile: unknown,
): Record<string, unknown> | undefined {
  const packages = isRecord(lockfile) ? lockfile['packages'] : undefined;
  return isRecord(packages) ? packages : undefined;
}
