import { statSync } from 'node:fs';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, type Browser, type Page } from '@playwright/test';
import { answerPrototypeRequests } from '../answerPrototypeRequests/answerPrototypeRequests.ts';
import { isRecord } from '../isRecord/isRecord.ts';
import { runGate } from '../reportViolations/reportViolations.ts';
import { findPathInside, serveFolder } from '../serveFolder/serveFolder.ts';

const PROTOTYPE_FOLDER = join(
  import.meta.dirname,
  '..',
  '..',
  'docs',
  'design',
  'prototype',
);
const DEFAULT_STORYBOOK_URL = 'http://127.0.0.1:6006';
const USAGE =
  'usage: npm run compare:render -- <prototype file> <story id> <width>';
// The height of the design's reference viewport; the screenshots are of the
// full page.
const VIEWPORT_HEIGHT = 900;
const TIMEOUT_MS = 30_000;

export type ComparisonRequest = {
  // Relative to the prototype folder.
  prototypeFile: string;
  storyId: string;
  // In CSS pixels.
  width: number;
  // Without a slash at the end.
  storybookUrl: string;
  prototypeFolder?: string | undefined;
  // How long the Story may take to finish once its page has loaded.
  timeoutMs?: number;
};

export type Comparison = { prototypePath: string; storyPath: string };

// Reads the arguments of the script, and the address of Storybook from
// DASHCASH_STORYBOOK_URL; throws on arguments it cannot use.
export function readComparisonRequest(
  args: readonly string[],
  env: NodeJS.ProcessEnv,
): ComparisonRequest {
  const [prototypeFile, storyId, width] = args;
  if (
    prototypeFile === undefined ||
    storyId === undefined ||
    width === undefined ||
    args.length > 3
  ) {
    throw new Error(USAGE);
  }
  if (!/^[1-9]\d*$/.test(width)) {
    throw new Error(
      `the width must be a positive whole number of pixels: ${width}`,
    );
  }
  const storybookUrl = env['DASHCASH_STORYBOOK_URL'] ?? '';
  return {
    prototypeFile,
    storyId,
    width: Number(width),
    storybookUrl: (storybookUrl === ''
      ? DEFAULT_STORYBOOK_URL
      : storybookUrl
    ).replace(/\/+$/, ''),
  };
}

function checkPrototypeFile(folder: string, file: string): void {
  const path = findPathInside(folder, file);
  if (
    path === undefined ||
    statSync(path, { throwIfNoEntry: false })?.isFile() !== true
  ) {
    throw new Error(`no prototype file ${file} in ${folder}`);
  }
}

// The entries of Storybook's index, by id; throws when no Storybook answers.
async function readStoryIndex(
  storybookUrl: string,
): Promise<Record<string, unknown>> {
  let index: unknown;
  try {
    const response = await fetch(`${storybookUrl}/index.json`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    index = await response.json();
  } catch {
    index = undefined;
  }
  const entries = isRecord(index) ? index['entries'] : undefined;
  if (!isRecord(entries)) {
    throw new Error(
      `Storybook is unreachable at ${storybookUrl}: start it with npm run storybook`,
    );
  }
  return entries;
}

async function checkStory({
  storyId,
  storybookUrl,
}: ComparisonRequest): Promise<void> {
  const entries = await readStoryIndex(storybookUrl);
  const entry = Object.hasOwn(entries, storyId) ? entries[storyId] : undefined;
  if (!isRecord(entry) || entry['type'] !== 'story') {
    throw new Error(`unknown story id ${storyId}`);
  }
}

// The expressions evaluated in a page. They are text, not functions: Stryker
// instruments functions with helpers that no page has.

// Storybook puts 16px around every Story whose layout is not fullscreen: on the
// body when padded, on the Story's root when centered. The prototype has none.
// It is taken away before the Story renders, so that its Play function and its
// layout already run at the final width.
const REMOVE_FRAME_PADDING = `{
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(\`
    .sb-show-main.sb-main-padded,
    .sb-show-main.sb-main-centered #storybook-root { padding: 0 !important }
  \`);
  document.adoptedStyleSheets = [sheet];
}`;
const IS_BLANK = `[...document.body.querySelectorAll('*')].every((element) => {
  const { width, height } = element.getBoundingClientRect();
  return width === 0 || height === 0;
})`;
// A Story whose file does not load shows the error page and never finishes.
const HAS_ENDED = `document.body.classList.contains('sb-show-errordisplay') ||
  window.__STORYBOOK_ADDONS_CHANNEL__?.last('storyFinished') !== undefined`;
// The text of Storybook's error page; null when it shows the Story.
const READ_ERROR = `document.body.classList.contains('sb-show-errordisplay')
  ? document.querySelector('#error-message')?.textContent ?? ''
  : null`;

const END_TRANSITIONS = `Promise.allSettled(
  document.getAnimations()
    .filter((animation) => animation instanceof CSSTransition)
    .map((transition) => transition.finished),
).then(() => null)`;

function openPage(browser: Browser, width: number): Promise<Page> {
  return browser.newPage({ viewport: { width, height: VIEWPORT_HEIGHT } });
}

// A full-page screenshot with nothing hovered. Chromium on Linux hovers what
// lies in the top left corner without any pointer movement, so the pointer is
// moved out of the page first.
async function takeScreenshot(page: Page): Promise<Buffer> {
  await page.mouse.move(-1, -1);
  await page.evaluate(END_TRANSITIONS);
  return page.screenshot({ fullPage: true });
}

// Opens the prototype file and takes its screenshot; throws when it asks for
// an address the repository keeps no answer for, or shows nothing.
async function capturePrototype(
  page: Page,
  origin: string,
  file: string,
): Promise<Buffer> {
  const refused = await answerPrototypeRequests(page.context());
  // The runtime fetches each component's own file while it renders, so the
  // prototype is complete once no request is left.
  await page.goto(`${origin}/${encodeURI(file)}`, {
    waitUntil: 'networkidle',
  });
  if (refused.length > 0) {
    throw new Error(
      `the prototype ${file} asks for what is not kept here: ${refused.join(', ')}`,
    );
  }
  if (await page.evaluate<boolean>(IS_BLANK)) {
    throw new Error(`the prototype ${file} renders nothing`);
  }
  return takeScreenshot(page);
}

// Opens the Story without the padding of Storybook's frame and takes its
// screenshot once its Play function has finished; throws when Storybook shows
// its error page instead.
async function captureStory(
  page: Page,
  { storyId, storybookUrl, timeoutMs = TIMEOUT_MS }: ComparisonRequest,
): Promise<Buffer> {
  const query = new URLSearchParams({ id: storyId, viewMode: 'story' });
  await page.addInitScript(REMOVE_FRAME_PADDING);
  await page.goto(`${storybookUrl}/iframe.html?${query.toString()}`);
  try {
    await page.waitForFunction(HAS_ENDED, undefined, { timeout: timeoutMs });
  } catch {
    throw new Error(
      `the story ${storyId} did not finish within ${String(timeoutMs)} ms`,
    );
  }
  const error = await page.evaluate<string | null>(READ_ERROR);
  if (error !== null) {
    throw new Error(`the story ${storyId} does not render: ${error.trim()}`);
  }
  return takeScreenshot(page);
}

// Saves a full-page screenshot of the prototype file and one of the Story,
// both at the width, to a new temporary folder. The browser and the server
// that serves the prototype are closed in any case; nothing is saved when
// either page fails.
export async function compareRender(
  request: ComparisonRequest,
): Promise<Comparison> {
  const { prototypeFile, width, prototypeFolder = PROTOTYPE_FOLDER } = request;
  checkPrototypeFile(prototypeFolder, prototypeFile);
  await checkStory(request);
  const server = await serveFolder(prototypeFolder);
  try {
    const browser = await chromium.launch();
    try {
      const prototype = await capturePrototype(
        await openPage(browser, width),
        server.origin,
        prototypeFile,
      );
      const story = await captureStory(await openPage(browser, width), request);
      const folder = await mkdtemp(join(tmpdir(), 'dashcash-compare-render-'));
      const prototypePath = join(folder, 'prototype.png');
      const storyPath = join(folder, 'story.png');
      await writeFile(prototypePath, prototype);
      await writeFile(storyPath, story);
      return { prototypePath, storyPath };
    } finally {
      await browser.close();
    }
  } finally {
    await server.close();
  }
}

// Runs the comparison the arguments ask for and prints both paths.
async function printComparison(): Promise<[]> {
  const { prototypePath, storyPath } = await compareRender(
    readComparisonRequest(process.argv.slice(2), process.env),
  );
  process.stdout.write(`prototype: ${prototypePath}\nstory: ${storyPath}\n`);
  return [];
}

if (import.meta.main) {
  await runGate(printComparison);
}
