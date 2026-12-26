import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, isAbsolute, join, relative } from 'node:path';

const HOST = '127.0.0.1';
const DEFAULT_TYPE = 'application/octet-stream';
const CONTENT_TYPES: Readonly<Record<string, string | undefined>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

export type FolderServer = {
  // `http://127.0.0.1:<port>`, without a slash at the end.
  origin: string;
  close: () => Promise<void>;
};

// The path of a file inside the folder; undefined when the name leads out of
// it or to the folder itself.
export function findPathInside(
  folder: string,
  name: string,
): string | undefined {
  const path = join(folder, name);
  const inside = relative(folder, path);
  return inside === '' || inside.startsWith('..') || isAbsolute(inside)
    ? undefined
    : path;
}

// The file a request names; throws when it names none inside the folder.
async function readRequestedFile(
  folder: string,
  url: string,
): Promise<{ body: Buffer; type: string }> {
  const name = decodeURIComponent(new URL(url, `http://${HOST}`).pathname);
  const path = findPathInside(folder, name);
  if (path === undefined) {
    throw new Error(`${name} is outside the folder`);
  }
  return {
    body: await readFile(path),
    type: CONTENT_TYPES[extname(path)] ?? DEFAULT_TYPE,
  };
}

// Serves the files of a folder over HTTP on a free port of 127.0.0.1 until it
// is closed. Whatever is no file inside the folder is answered with 404.
export async function serveFolder(folder: string): Promise<FolderServer> {
  const server = createServer((request, response) => {
    readRequestedFile(folder, request.url ?? '/').then(
      ({ body, type }) => {
        response.writeHead(200, { 'content-type': type }).end(body);
      },
      () => {
        response.writeHead(404).end();
      },
    );
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, HOST, resolve);
  });
  const { port } = server.address() as AddressInfo;
  return {
    origin: `http://${HOST}:${String(port)}`,
    close: () =>
      new Promise((resolve) => {
        server.close(() => {
          resolve();
        });
        server.closeAllConnections();
      }),
  };
}
