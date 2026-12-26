import { execFile } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
  onTestFinished,
} from 'vitest';
import { serveFolder, type FolderServer } from '../serveFolder/serveFolder.ts';
import { readImage } from '../test-support/readImage/readImage.ts';
import { runNpmScript } from '../test-support/runNpmScript/runNpmScript.ts';
import {
  buildCleanEnv,
  ROOT,
} from '../test-support/sampleRepository/sampleRepository.ts';
import {
  compareRender,
  readComparisonRequest,
  type Comparison,
  type ComparisonRequest,
} from './compareRender.ts';

const SCRIPT = join(ROOT, 'scripts', 'compareRender', 'compareRender.ts');

// --color-accent #749dc4: the fill of the prototype's primary Button.
const ACCENT = [116, 157, 196] as const;
const GREEN = [0, 128, 0] as const;
const RED = [255, 0, 0] as const;

// A stand-in for Storybook: its index, and a preview page that marks itself
// the way Storybook's does. The Box turns from red to green when its Play
// function ends, 300 ms after it is drawn.
const INDEX = {
  v: 5,
  entries: {
    'sample-box--default': { type: 'story', id: 'sample-box--default' },
    'sample-box--broken': { type: 'story', id: 'sample-box--broken' },
    'sample-box--unloaded': { type: 'story', id: 'sample-box--unloaded' },
    'sample-box--endless': { type: 'story', id: 'sample-box--endless' },
    'sample-box--docs': { type: 'docs', id: 'sample-box--docs' },
    'sample-box--padded': { type: 'story', id: 'sample-box--padded' },
    'sample-box--centered': { type: 'story', id: 'sample-box--centered' },
  },
};
// The two .sb-show-main rules are the padding of Storybook's frame.
const PREVIEW = `<!doctype html>
<style>body { margin: 0 } #box { height: 1500px; background: rgb(255, 0, 0) }
#box:hover { background: rgb(255, 0, 0) !important }
.sb-show-main.sb-main-padded { padding: 1rem }
.sb-show-main.sb-main-centered #storybook-root { padding: 1rem }</style>
<body><div id="error-message"></div><div id="storybook-root"><div id="box"></div></div>
<script>
  const id = new URLSearchParams(location.search).get('id');
  let finished;
  window.__STORYBOOK_ADDONS_CHANNEL__ = {
    last: (event) => (event === 'storyFinished' ? finished : undefined),
  };
  if (id === 'sample-box--default') {
    document.body.className = 'sb-show-main';
    setTimeout(() => {
      document.querySelector('#box').style.background = 'rgb(0, 128, 0)';
      finished = [{ storyId: id }];
    }, 300);
  } else if (id === 'sample-box--broken') {
    document.body.className = 'sb-show-errordisplay';
    document.querySelector('#error-message').textContent = 'the box broke';
    finished = [{ storyId: id }];
  } else if (id === 'sample-box--unloaded') {
    document.body.className = 'sb-show-errordisplay';
    document.querySelector('#error-message').textContent = 'no such module';
  } else if (id === 'sample-box--padded' || id === 'sample-box--centered') {
    document.body.className = 'sb-show-main sb-main-' + id.split('--')[1];
    setTimeout(() => {
      // Green only if the Play function already has the whole width.
      const box = document.querySelector('#box');
      box.style.background =
        box.offsetWidth === innerWidth ? 'rgb(0, 128, 0)' : 'rgb(255, 0, 0)';
      finished = [{ storyId: id }];
    }, 300);
  }
</script>`;

const PROTOTYPES = {
  'Green Box.html':
    '<!doctype html><style>body { margin: 0 } div { transition: background 200ms } div:hover { background: rgb(255, 0, 0) !important }</style><div style="height: 1200px; background: rgb(0, 128, 0)"></div>',
  'Late.html':
    '<!doctype html><script>fetch("Green Box.html").then((r) => r.text()).then((t) => { document.body.innerHTML = t; });</script>',
  'Blank.html': '<!doctype html><p></p><div hidden>hidden</div>',
  'External.html':
    '<!doctype html><p>sample</p><img src="https://example.invalid/logo.png">',
};

describe('readComparisonRequest', () => {
  const ARGUMENTS = ['Button.dc.html', 'primitives-button--primary', '900'];

  it('reads the prototype file, the story id and the width', () => {
    expect(readComparisonRequest(ARGUMENTS, {})).toEqual({
      prototypeFile: 'Button.dc.html',
      storyId: 'primitives-button--primary',
      width: 900,
      storybookUrl: 'http://127.0.0.1:6006',
    });
  });

  it.each([
    ['http://127.0.0.1:7007', 'http://127.0.0.1:7007'],
    ['http://127.0.0.1:7007/', 'http://127.0.0.1:7007'],
    ['', 'http://127.0.0.1:6006'],
  ])('takes DASHCASH_STORYBOOK_URL %j as %s', (value, url) => {
    expect(
      readComparisonRequest(ARGUMENTS, { DASHCASH_STORYBOOK_URL: value })
        .storybookUrl,
    ).toBe(url);
  });

  it.each([
    [[]],
    [['Button.dc.html', 'primitives-button--primary']],
    [[...ARGUMENTS, 'more']],
  ])('explains its use for the arguments %j', (args) => {
    expect(() => readComparisonRequest(args, {})).toThrow(
      'usage: npm run compare:render -- <prototype file> <story id> <width>',
    );
  });

  it.each(['0', '-900', '90.5', '900px', 'wide', ''])(
    'refuses the width %j',
    (width) => {
      expect(() =>
        readComparisonRequest([...ARGUMENTS.slice(0, 2), width], {}),
      ).toThrow(
        `the width must be a positive whole number of pixels: ${width}`,
      );
    },
  );
});

// Chromium's exit can take many seconds while the other test files load the
// machine; Playwright ends it after 30 s. A test opens two browsers at most.
describe('compareRender', { timeout: 120_000 }, () => {
  let folder: string;
  let prototypeFolder: string;
  let storybook: FolderServer;

  beforeAll(async () => {
    folder = mkdtempSync(join(tmpdir(), 'dashcash-compare-render-test-'));
    prototypeFolder = join(folder, 'prototype');
    const storybookFolder = join(folder, 'storybook');
    mkdirSync(prototypeFolder);
    mkdirSync(storybookFolder);
    writeFileSync(join(folder, 'Outside.html'), '<p>outside</p>');
    for (const [name, content] of Object.entries(PROTOTYPES)) {
      writeFileSync(join(prototypeFolder, name), content);
    }
    writeFileSync(join(storybookFolder, 'index.json'), JSON.stringify(INDEX));
    writeFileSync(join(storybookFolder, 'iframe.html'), PREVIEW);
    storybook = await serveFolder(storybookFolder);
  });

  afterAll(async () => {
    await storybook.close();
    rmSync(folder, { recursive: true, force: true });
  });

  async function compare(
    request: Partial<ComparisonRequest>,
  ): Promise<Comparison> {
    const comparison = await compareRender({
      prototypeFile: 'Green Box.html',
      storyId: 'sample-box--default',
      width: 640,
      storybookUrl: storybook.origin,
      prototypeFolder,
      ...request,
    });
    onTestFinished(() => {
      rmSync(dirname(comparison.prototypePath), {
        recursive: true,
        force: true,
      });
    });
    return comparison;
  }

  it('saves a full page of both at the width, the story once its play function has finished', async () => {
    const { prototypePath, storyPath } = await compare({});

    expect(readImage(prototypePath, [GREEN])).toEqual({
      width: 640,
      height: 1200,
      counts: [640 * 1200],
    });
    expect(readImage(storyPath, [GREEN, RED])).toEqual({
      width: 640,
      height: 1500,
      counts: [640 * 1500, 0],
    });
  });

  it.each(['sample-box--padded', 'sample-box--centered'])(
    'renders %s without the padding of the frame of Storybook',
    async (storyId) => {
      const { storyPath } = await compare({ storyId });

      expect(readImage(storyPath, [GREEN])).toEqual({
        width: 640,
        height: 1500,
        counts: [640 * 1500],
      });
    },
  );

  it('saves both in one new folder outside the repository', async () => {
    const first = await compare({});
    const second = await compare({});

    expect(dirname(first.storyPath)).toBe(dirname(first.prototypePath));
    expect(dirname(second.prototypePath)).not.toBe(
      dirname(first.prototypePath),
    );
    expect(relative(ROOT, first.prototypePath)).toMatch(/^\.\.|^[A-Z]:/);
  });

  it('waits for what a prototype loads', async () => {
    const { prototypePath } = await compare({ prototypeFile: 'Late.html' });

    expect(readImage(prototypePath, [GREEN]).counts[0]).toBeGreaterThan(
      640 * 1000,
    );
  });

  it('renders the real prototype without network', async () => {
    const { prototypePath } = await compare({
      prototypeFile: 'Button.dc.html',
      prototypeFolder: undefined,
    });

    expect(readImage(prototypePath, [ACCENT]).counts[0]).toBeGreaterThan(1000);
  });

  it.each([
    [
      'a missing prototype file',
      { prototypeFile: 'Missing.html' },
      'no prototype file Missing.html in ',
    ],
    [
      'a file outside the prototype folder',
      { prototypeFile: '../Outside.html' },
      'no prototype file ../Outside.html in ',
    ],
    [
      'the prototype folder itself',
      { prototypeFile: '.' },
      'no prototype file . in ',
    ],
    [
      'an unknown story id',
      { storyId: 'sample-box--missing' },
      'unknown story id sample-box--missing',
    ],
    [
      'the id of a docs page',
      { storyId: 'sample-box--docs' },
      'unknown story id sample-box--docs',
    ],
    [
      'the name of an inherited property',
      { storyId: 'constructor' },
      'unknown story id constructor',
    ],
    [
      'a prototype that shows nothing',
      { prototypeFile: 'Blank.html' },
      'the prototype Blank.html renders nothing',
    ],
    [
      'a prototype that asks for another address',
      { prototypeFile: 'External.html' },
      'the prototype External.html asks for what is not kept here: https://example.invalid/logo.png',
    ],
    [
      'a story that throws',
      { storyId: 'sample-box--broken' },
      'the story sample-box--broken does not render: the box broke',
    ],
    [
      'a story whose file does not load, which never finishes',
      { storyId: 'sample-box--unloaded', timeoutMs: 2000 },
      'the story sample-box--unloaded does not render: no such module',
    ],
    [
      'a story that never finishes',
      { storyId: 'sample-box--endless', timeoutMs: 500 },
      'the story sample-box--endless did not finish within 500 ms',
    ],
  ])('fails for %s', async (_, request, message) => {
    await expect(compare(request)).rejects.toThrow(message);
  });

  it('fails when nothing answers at the address of Storybook', async () => {
    const closed = await serveFolder(folder);
    await closed.close();

    await expect(compare({ storybookUrl: closed.origin })).rejects.toThrow(
      `Storybook is unreachable at ${closed.origin}: start it with npm run storybook`,
    );
  });

  it.each([
    ['has no index', undefined],
    ['has an index that is no JSON', '<p>sample</p>'],
    ['has an index without entries', '{"v":5}'],
  ])('fails when what answers there %s', async (_, index) => {
    const other = mkdtempSync(join(folder, 'other-'));
    if (index !== undefined) {
      writeFileSync(join(other, 'index.json'), index);
    }
    const server = await serveFolder(other);
    try {
      await expect(compare({ storybookUrl: server.origin })).rejects.toThrow(
        `Storybook is unreachable at ${server.origin}`,
      );
    } finally {
      await server.close();
    }
  });

  // The process ends only when the browser and the server are closed.
  describe('as a script', () => {
    function runScript(
      storyId: string,
    ): Promise<{ code: number; stdout: string; stderr: string }> {
      return new Promise((resolve) => {
        const child = execFile(
          process.execPath,
          [SCRIPT, 'Button.dc.html', storyId, '640'],
          {
            cwd: folder,
            env: buildCleanEnv({ DASHCASH_STORYBOOK_URL: storybook.origin }),
          },
          (_, stdout, stderr) => {
            resolve({ code: child.exitCode ?? -1, stdout, stderr });
          },
        );
      });
    }

    it('prints both paths and ends', async () => {
      const { code, stdout, stderr } = await runScript('sample-box--default');

      expect(stderr).toBe('');
      expect(code).toBe(0);
      const lines = stdout.trim().split(/\r?\n/);
      const paths = lines.map((line) => line.replace(/^\w+: /, ''));
      expect(lines).toEqual([
        expect.stringMatching(/^prototype: .+\.png$/),
        expect.stringMatching(/^story: .+\.png$/),
      ]);
      expect(paths.map((path) => existsSync(path))).toEqual([true, true]);
      rmSync(dirname(paths[0] ?? ''), { recursive: true });
    });

    it('prints the reason and ends with exit code 1 after a failure', async () => {
      expect(await runScript('sample-box--broken')).toEqual({
        code: 1,
        stdout: '',
        stderr: 'the story sample-box--broken does not render: the box broke\n',
      });
    });

    it('is the npm script compare:render', () => {
      const { status, stderr } = runNpmScript('compare:render', ROOT);

      expect(status).toBe(1);
      expect(stderr).toContain('usage: npm run compare:render');
    });
  });
});
