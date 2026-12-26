import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { expect, test } from '@playwright/test';
import { serveFolder } from '../scripts/serveFolder/serveFolder.ts';
import { readImage } from '../scripts/test-support/readImage/readImage.ts';

// The Render comparison against a real Story and prototype (18 ticket 01). It
// drives no App build: it is here because verify:full runs it and verify does
// not, since it first builds a static Storybook. The folders of the build and
// of its cache are temporary, so a Storybook that is running keeps its own.

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const STORYBOOK = join(
  ROOT,
  'node_modules',
  'storybook',
  'dist',
  'bin',
  'dispatcher.js',
);
const SCRIPT = join(ROOT, 'scripts', 'compareRender', 'compareRender.ts');
const WIDTH = 640;
// --color-accent #749dc4: the fill of the primary Button, in the prototype and
// in the Story. Neither a blank page nor Storybook's error page shows it.
const ACCENT = [116, 157, 196] as const;

const run = promisify(execFile);

test('Compare the primary Button with its prototype', async () => {
  test.setTimeout(300_000);
  const folder = await mkdtemp(join(tmpdir(), 'dashcash-storybook-'));
  try {
    const built = join(folder, 'static');
    await run(process.execPath, [STORYBOOK, 'build', '--output-dir', built], {
      cwd: ROOT,
      env: { ...process.env, CACHE_DIR: join(folder, 'cache') },
      maxBuffer: 64 * 1024 * 1024,
    });
    const server = await serveFolder(built);
    try {
      const { stdout } = await run(
        process.execPath,
        [SCRIPT, 'Button.dc.html', 'primitives-button--primary', String(WIDTH)],
        { env: { ...process.env, DASHCASH_STORYBOOK_URL: server.origin } },
      );

      const paths = stdout
        .trim()
        .split(/\r?\n/)
        .map((line) => line.replace(/^\w+: /, ''));
      expect(paths).toHaveLength(2);
      for (const path of paths) {
        const { width, counts } = await readImage(path, [ACCENT]);
        expect(width, path).toBe(WIDTH);
        expect(counts[0], path).toBeGreaterThan(1000);
      }
      await rm(dirname(paths[0] ?? ''), { recursive: true });
    } finally {
      await server.close();
    }
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});
