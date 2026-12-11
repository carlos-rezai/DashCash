import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..', '..');
const PACKAGE = 'chrome-devtools-mcp';
const IS_WINDOWS = process.platform === 'win32';
// The binary npm links into the repository's own node_modules/.bin, never
// npx. On Windows that is npm's .cmd shim, which Node starts only through a
// shell.
const BINARY = join(
  ROOT,
  'node_modules',
  '.bin',
  IS_WINDOWS ? `${PACKAGE}.cmd` : PACKAGE,
);
const ARGUMENTS = [
  '--browser-url=http://127.0.0.1:9222',
  '--no-usage-statistics',
];
const ENVIRONMENT = {
  ...process.env,
  CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS: '1',
  CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS: '1',
};
// The tools the reviewer relies on.
const EXPECTED_TOOLS = [
  'take_snapshot',
  'take_screenshot',
  'list_console_messages',
  'evaluate_script',
  'navigate_page',
  'click',
  'resize_page',
];
const PROTOCOL_VERSION = '2025-06-18';
const TEST_TIMEOUT_MS = 60_000;
const STOP_TIMEOUT_MS = 10_000;
const README_DEBUG_PORT_LINE = '`npm run dev` opens a debug port';
const README_NAMES = [
  'DevTools MCP',
  'node_modules/.bin/chrome-devtools-mcp',
  '--no-usage-statistics',
  'CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS',
];

interface JsonRpcMessage {
  id?: unknown;
  result?: unknown;
  error?: unknown;
}

interface Pending {
  resolve: (result: unknown) => void;
  reject: (error: Error) => void;
}

interface Server {
  request: (method: string, params: object) => Promise<unknown>;
  notify: (method: string) => void;
  // Resolves true once the process has ended and its pipes have closed,
  // false when that has not happened within STOP_TIMEOUT_MS.
  stop: () => Promise<boolean>;
}

// Starts the installed server and speaks MCP JSON-RPC to it over stdio, one
// message per line.
function startServer(): Server {
  const options = {
    cwd: ROOT,
    env: ENVIRONMENT,
    stdio: ['pipe', 'pipe', 'pipe'] as ['pipe', 'pipe', 'pipe'],
  };
  // The shell takes one command line: Node concatenates arguments for it
  // unescaped and warns, so the line is written here.
  const child = IS_WINDOWS
    ? spawn(`"${BINARY}" ${ARGUMENTS.join(' ')}`, { ...options, shell: true })
    : spawn(BINARY, ARGUMENTS, options);
  const pending = new Map<number, Pending>();
  let nextId = 1;
  let stderr = '';
  let closed = false;

  function rejectAll(error: Error): void {
    for (const entry of pending.values()) {
      entry.reject(error);
    }
    pending.clear();
  }

  const closing = new Promise<void>((resolve) => {
    child.once('close', () => {
      closed = true;
      rejectAll(new Error(`the server ended before answering: ${stderr}`));
      resolve();
    });
  });

  child.once('error', (error) => {
    rejectAll(error);
  });
  child.stdin.on('error', () => {
    // A write after the server has ended; its request is rejected on close.
  });
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk: string) => {
    stderr += chunk;
  });
  createInterface({ input: child.stdout }).on('line', (line) => {
    let message: JsonRpcMessage;
    try {
      message = JSON.parse(line) as JsonRpcMessage;
    } catch {
      return;
    }
    if (typeof message.id !== 'number') {
      return;
    }
    const entry = pending.get(message.id);
    if (entry === undefined) {
      return;
    }
    pending.delete(message.id);
    if (message.error === undefined) {
      entry.resolve(message.result);
    } else {
      entry.reject(new Error(JSON.stringify(message.error)));
    }
  });

  function send(message: object): void {
    child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...message })}\n`);
  }

  return {
    request(method, params) {
      const id = nextId;
      nextId += 1;
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        send({ id, method, params });
      });
    },
    notify(method) {
      send({ method });
    },
    async stop() {
      if (!closed) {
        // The shell on Windows runs the server as its child: end the tree.
        if (IS_WINDOWS && child.pid !== undefined) {
          spawnSync('taskkill', ['/pid', String(child.pid), '/t', '/f'], {
            stdio: 'ignore',
          });
        } else {
          child.kill();
        }
      }
      let timer: NodeJS.Timeout | undefined;
      const timeout = new Promise<void>((resolve) => {
        timer = setTimeout(resolve, STOP_TIMEOUT_MS);
      });
      await Promise.race([closing, timeout]);
      clearTimeout(timer);
      return closed;
    },
  };
}

async function listToolNames(server: Server): Promise<string[]> {
  const names: string[] = [];
  let cursor: string | undefined;
  do {
    const result = (await server.request(
      'tools/list',
      cursor === undefined ? {} : { cursor },
    )) as { tools?: { name: string }[]; nextCursor?: string };
    names.push(...(result.tools ?? []).map((tool) => tool.name));
    cursor = result.nextCursor;
  } while (cursor !== undefined);
  return names;
}

function readDevDependencies(): Record<string, string> {
  const packageJson = JSON.parse(
    readFileSync(join(ROOT, 'package.json'), 'utf8'),
  ) as { devDependencies?: Record<string, string> };
  return packageJson.devDependencies ?? {};
}

describe('devtools mcp', () => {
  it(
    'lists the reviewer tools from the installed binary without a browser, then ends it',
    async () => {
      expect(existsSync(BINARY), `${BINARY} is not installed`).toBe(true);

      const server = startServer();
      let ended: boolean;
      try {
        await server.request('initialize', {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: {},
          clientInfo: { name: 'devtools-mcp-gate', version: '0.0.0' },
        });
        server.notify('notifications/initialized');

        expect(await listToolNames(server)).toEqual(
          expect.arrayContaining(EXPECTED_TOOLS),
        );
      } finally {
        ended = await server.stop();
      }
      expect(ended).toBe(true);
    },
    TEST_TIMEOUT_MS,
  );

  it('pins chrome-devtools-mcp exactly as a root dev dependency', () => {
    expect(readDevDependencies()[PACKAGE] ?? '').toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('names the DevTools MCP, its binary and both switches on the README debug-port line', () => {
    const line =
      readFileSync(join(ROOT, 'README.md'), 'utf8')
        .split(/\r?\n/)
        .find((text) => text.startsWith(README_DEBUG_PORT_LINE)) ?? '';

    expect(README_NAMES.filter((name) => !line.includes(name))).toEqual([]);
  });
});
