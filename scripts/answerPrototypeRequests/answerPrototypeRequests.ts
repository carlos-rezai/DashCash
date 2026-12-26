import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import type { BrowserContext } from '@playwright/test';

const ROOT = join(import.meta.dirname, '..', '..');
const VENDOR = join(ROOT, 'docs', 'design', 'vendor');
// The fonts are the app's own: the desktop member depends on them.
const resolveFont = createRequire(
  join(ROOT, 'apps', 'desktop', 'package.json'),
).resolve;

// The two scripts the prototype's runtime loads, and their kept copies. These
// end in .txt because Stryker adds a line to every .js file in its sandbox, and
// the prototype's integrity hashes accept only the unchanged bytes.
const SCRIPTS: ReadonlyMap<string, string> = new Map([
  [
    'https://unpkg.com/react@18.3.1/umd/react.production.min.js',
    'react.production.min.js.txt',
  ],
  [
    'https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js',
    'react-dom.production.min.js.txt',
  ],
]);

// The one stylesheet the prototype's styles import, and the same faces in the
// installed packages.
const FONT_STYLES =
  'https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;700&family=Barlow+Condensed:wght@400;600&display=swap';
const FACES: readonly (readonly [string, number])[] = [
  ['barlow', 400],
  ['barlow', 500],
  ['barlow', 700],
  ['barlow-condensed', 400],
  ['barlow-condensed', 600],
];
const FONT_FILES = 'https://fonts.gstatic.com/';
const FONT_FILE = /^(barlow|barlow-condensed)\/files\/([\w-]+\.woff2?)$/;

type Answer = { contentType: string; body: string | Buffer };

// The packages' stylesheets joined, each file named under FONT_FILES.
async function readFontStyles(): Promise<string> {
  const styles = await Promise.all(
    FACES.map(async ([name, weight]) => {
      const path = resolveFont(`@fontsource/${name}/${String(weight)}.css`);
      const css = await readFile(path, 'utf8');
      return css.replaceAll('url(./files/', `url(${FONT_FILES}${name}/files/`);
    }),
  );
  return styles.join('\n');
}

// The answer kept for an address; undefined when there is none.
async function findAnswer(address: string): Promise<Answer | undefined> {
  const script = SCRIPTS.get(address);
  if (script !== undefined) {
    return {
      contentType: 'text/javascript; charset=utf-8',
      body: await readFile(join(VENDOR, script)),
    };
  }
  if (address === FONT_STYLES) {
    return {
      contentType: 'text/css; charset=utf-8',
      body: await readFontStyles(),
    };
  }
  const file = address.startsWith(FONT_FILES)
    ? FONT_FILE.exec(address.slice(FONT_FILES.length))
    : null;
  return file === null
    ? undefined
    : {
        contentType: 'font/woff2',
        body: await readFile(
          resolveFont(`@fontsource/${file[1] ?? ''}/files/${file[2] ?? ''}`),
        ),
      };
}

// Answers what the prototype loads from unpkg and Google Fonts from the files
// kept in the repository and the installed font packages, so a page of the
// context needs no network. Every other request that leaves 127.0.0.1 is
// refused, and its address joins the returned list.
export async function answerPrototypeRequests(
  context: BrowserContext,
): Promise<readonly string[]> {
  const refused: string[] = [];
  await context.route(
    (url) => url.hostname !== '127.0.0.1',
    async (route) => {
      const address = route.request().url();
      const answer = await findAnswer(address);
      if (answer === undefined) {
        refused.push(address);
        await route.abort();
        return;
      }
      await route.fulfill({
        ...answer,
        headers: { 'access-control-allow-origin': '*' },
      });
    },
  );
  return refused;
}
