import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, type Browser, type Page } from '@playwright/test';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';
import { serveFolder, type FolderServer } from '../serveFolder/serveFolder.ts';
import { ROOT } from '../test-support/sampleRepository/sampleRepository.ts';
import { answerPrototypeRequests } from './answerPrototypeRequests.ts';

const PROTOTYPE = join(ROOT, 'docs', 'design', 'prototype');

// The address and the integrity hash of a script, read from the prototype's
// own runtime, so a prototype that asks for another React fails here.
function readScript(name: string): { src: string; integrity: string } {
  const runtime = readFileSync(join(PROTOTYPE, 'support.js'), 'utf8');
  return {
    src: new RegExp(`var ${name}_URL = "([^"]+)"`).exec(runtime)?.[1] ?? '',
    integrity:
      new RegExp(`var ${name}_SRI = "([^"]+)"`).exec(runtime)?.[1] ?? '',
  };
}

function readFontsAddress(): string {
  const folder = '_ds/industry-f2e85e32-8671-471e-b527-852aab1772ed';
  const styles = readFileSync(join(PROTOTYPE, folder, 'styles.css'), 'utf8');
  return /@import url\('([^']+)'\)/.exec(styles)?.[1] ?? '';
}

// Chromium's exit can take many seconds while the other test files load the
// machine; Playwright ends it after 30 s.
const CLOSE_TIMEOUT_MS = 60_000;

describe('answerPrototypeRequests', { timeout: 30_000 }, () => {
  let folder: string;
  let server: FolderServer;
  let browser: Browser;
  let page: Page;
  let refused: readonly string[];

  beforeAll(async () => {
    folder = mkdtempSync(join(tmpdir(), 'dashcash-answer-requests-'));
    writeFileSync(join(folder, 'page.html'), '<!doctype html><p>sample</p>');
    server = await serveFolder(folder);
    browser = await chromium.launch();
  });

  afterAll(async () => {
    await browser.close();
    await server.close();
    rmSync(folder, { recursive: true, force: true });
  }, CLOSE_TIMEOUT_MS);

  beforeEach(async () => {
    const context = await browser.newContext();
    refused = await answerPrototypeRequests(context);
    page = await context.newPage();
    await page.goto(`${server.origin}/page.html`);
  }, 30_000);

  afterEach(async () => {
    await page.context().close();
  });

  it('answers the React scripts so that they pass the integrity check of the prototype', async () => {
    const version = await page.evaluate(
      async (scripts) => {
        for (const { src, integrity } of scripts) {
          await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            Object.assign(script, { src, integrity, crossOrigin: 'anonymous' });
            script.onload = resolve;
            script.onerror = () => {
              reject(new Error(`failed to load ${src}`));
            };
            document.head.append(script);
          });
        }
        const { React, ReactDOM } = window as unknown as Record<
          'React' | 'ReactDOM',
          { version: string }
        >;
        return [React.version, ReactDOM.version];
      },
      [readScript('REACT'), readScript('REACT_DOM')],
    );

    expect(version).toEqual(['18.3.1', '18.3.1-next-f1338f8080-20240426']);
    expect(refused).toEqual([]);
  });

  it('answers the font stylesheet with the faces it asks for, and their files', async () => {
    const faces = await page.evaluate(async (href) => {
      await new Promise((resolve, reject) => {
        const link = document.createElement('link');
        Object.assign(link, { rel: 'stylesheet', href });
        link.onload = resolve;
        link.onerror = () => {
          reject(new Error(`failed to load ${href}`));
        };
        document.head.append(link);
      });
      const names = [...document.fonts].map(
        ({ family, weight }) => `${family.replaceAll(/["']/g, '')} ${weight}`,
      );
      const loaded = await Promise.all(
        ['400 16px Barlow', '600 16px "Barlow Condensed"'].map((font) =>
          document.fonts.load(font, 'Import CSV'),
        ),
      );
      return {
        names: [...new Set(names)].sort(),
        states: loaded.map((list) => list.map(({ status }) => status)),
      };
    }, readFontsAddress());

    expect(faces).toEqual({
      names: [
        'Barlow 400',
        'Barlow 500',
        'Barlow 700',
        'Barlow Condensed 400',
        'Barlow Condensed 600',
      ],
      states: [['loaded'], ['loaded']],
    });
    expect(refused).toEqual([]);
  });

  it.each([
    'https://example.invalid/logo.png',
    'https://unpkg.com/react@19.0.0/umd/react.production.min.js',
    'https://fonts.googleapis.com/css2?family=Roboto',
    'https://fonts.gstatic.com/roboto/files/../package.json',
  ])('refuses %s and names it', async (address) => {
    const answered = await page.evaluate(
      (url) =>
        fetch(url).then(
          () => true,
          () => false,
        ),
      address,
    );

    expect(answered).toBe(false);
    expect(refused).toEqual([new URL(address).href]);
  });

  it('leaves the requests to 127.0.0.1 alone', async () => {
    const status = await page.evaluate(
      async (url) => (await fetch(url)).status,
      `${server.origin}/page.html`,
    );

    expect(status).toBe(200);
    expect(refused).toEqual([]);
  });
});
