import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readNpmrcSettings } from '../../scripts/readNpmrcSettings/readNpmrcSettings.ts';

const ROOT = join(import.meta.dirname, '..', '..');

function readRootFile(path: string): string {
  return readFileSync(join(ROOT, path), 'utf8');
}

const packageJson = JSON.parse(readRootFile('package.json')) as {
  allowScripts?: Record<string, boolean>;
};
const npmrc = readNpmrcSettings(readRootFile('.npmrc'));

describe('install scripts', () => {
  it('approves the install script of esbuild, by name, and of no other package', () => {
    expect(packageJson.allowScripts).toEqual({ esbuild: true });
  });

  it('fails an install on a script that is not approved, instead of warning', () => {
    expect(npmrc.get('strict-allow-scripts')).toBe('true');
  });

  // Either one overrides strict-allow-scripts.
  it.each(['ignore-scripts', 'dangerously-allow-all-scripts'])(
    'does not switch the allowlist off with %s in .npmrc',
    (setting) => {
      expect(npmrc.get(setting) ?? 'false').toBe('false');
    },
  );
});
