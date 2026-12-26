import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { serveFolder, type FolderServer } from './serveFolder.ts';

describe('serveFolder', () => {
  let parent: string;
  let server: FolderServer;

  beforeEach(async () => {
    parent = mkdtempSync(join(tmpdir(), 'dashcash-serve-folder-'));
    const folder = join(parent, 'served');
    mkdirSync(join(folder, 'lib'), { recursive: true });
    writeFileSync(join(parent, 'secret.txt'), 'outside');
    writeFileSync(join(folder, 'Two Words.html'), '<p>two words</p>');
    writeFileSync(join(folder, 'lib', 'store.js'), 'const sample = 1;');
    server = await serveFolder(folder);
  });

  afterEach(async () => {
    await server.close();
    rmSync(parent, { recursive: true, force: true });
  });

  it('listens on 127.0.0.1, on a port of its own', async () => {
    const other = await serveFolder(parent);
    try {
      expect(server.origin).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
      expect(other.origin).not.toBe(server.origin);
    } finally {
      await other.close();
    }
  });

  it('serves a file whose name has a space', async () => {
    const response = await fetch(`${server.origin}/Two%20Words.html?a=b`);

    expect(response.status).toBe(200);
    expect(await response.text()).toBe('<p>two words</p>');
  });

  it.each([
    ['page.html', 'text/html; charset=utf-8'],
    ['page.js', 'text/javascript; charset=utf-8'],
    ['page.css', 'text/css; charset=utf-8'],
    ['page.json', 'application/json; charset=utf-8'],
    ['page.svg', 'image/svg+xml'],
    ['page.png', 'image/png'],
    ['page.woff2', 'font/woff2'],
    ['page.bin', 'application/octet-stream'],
  ])('serves %s as %s', async (file, type) => {
    writeFileSync(join(parent, 'served', file), 'x');

    const response = await fetch(`${server.origin}/${file}`);

    expect(response.headers.get('content-type')).toBe(type);
  });

  it.each([
    ['a missing file', '/missing.html'],
    ['a folder', '/lib'],
    ['a file outside the folder', '/..%2fsecret.txt'],
    ['a file outside the folder, with a backslash', '/..%5csecret.txt'],
    ['a malformed path', '/%E0%A4%A'],
  ])('answers 404 for %s', async (_, path) => {
    const response = await fetch(`${server.origin}${path}`);

    expect(response.status).toBe(404);
    expect(await response.text()).toBe('');
  });

  it('answers no request once closed', async () => {
    const closed = await serveFolder(parent);
    expect((await fetch(`${closed.origin}/secret.txt`)).status).toBe(200);

    await closed.close();

    await expect(fetch(`${closed.origin}/secret.txt`)).rejects.toThrow();
  });
});
