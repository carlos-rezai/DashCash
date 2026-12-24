import { describe, expect, it } from 'vitest';
import { readLockfilePackages } from './readLockfilePackages.ts';

// Every package here is invented.
const PACKAGES = {
  '': { name: 'sample-app', version: '0.0.0' },
  'node_modules/left-kit': { version: '1.3.0' },
};

describe('readLockfilePackages', () => {
  it('returns the packages object of a parsed lockfile', () => {
    expect(
      readLockfilePackages({
        name: 'sample-app',
        lockfileVersion: 3,
        packages: PACKAGES,
      }),
    ).toEqual(PACKAGES);
  });

  it('returns an empty packages object as it is', () => {
    expect(readLockfilePackages({ packages: {} })).toEqual({});
  });

  it.each([
    ['null', null],
    ['undefined', undefined],
    [
      'an array, even one that carries packages',
      Object.assign([], { packages: PACKAGES }),
    ],
  ])('returns undefined when the lockfile is %s', (_case, lockfile) => {
    expect(readLockfilePackages(lockfile)).toBeUndefined();
  });

  it.each([
    ['missing', { lockfileVersion: 3 }],
    ['null', { packages: null }],
    ['an array', { packages: [{ version: '1.3.0' }] }],
    ['a string', { packages: 'node_modules/left-kit' }],
  ])('returns undefined when its packages is %s', (_case, lockfile) => {
    expect(readLockfilePackages(lockfile)).toBeUndefined();
  });
});
