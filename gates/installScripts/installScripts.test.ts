import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..', '..');

function readRootFile(path: string): string {
  return readFileSync(join(ROOT, path), 'utf8');
}

// The project-wide settings of an .npmrc as npm reads them: ini lines with
// optional spaces and quotes, a comment after ; or #, a bare key meaning true,
// the last line of a key winning, and nothing below a [section] header.
function npmrcSettings(npmrc: string): Map<string, string> {
  const settings = new Map<string, string>();
  for (const line of npmrc.split(/[\r\n]+/)) {
    const text = line.replace(/[;#].*$/, '').trim();
    if (text.startsWith('[')) break;
    if (text === '') continue;

    const [key = '', ...value] = text
      .split('=')
      .map((part) => part.trim().replace(/^(["'])(.*)\1$/, '$2'));
    settings.set(key, value.length === 0 ? 'true' : value.join('='));
  }
  return settings;
}

const packageJson = JSON.parse(readRootFile('package.json')) as {
  allowScripts?: Record<string, boolean>;
};
const npmrc = npmrcSettings(readRootFile('.npmrc'));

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
