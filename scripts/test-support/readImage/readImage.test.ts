import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readImage } from './readImage.ts';

describe('readImage', { timeout: 60_000 }, () => {
  let folder: string;
  let path: string;

  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), 'dashcash-read-image-'));
    path = join(folder, 'sample.png');
  });

  afterEach(() => {
    rmSync(folder, { recursive: true, force: true });
  });

  // The gradient above the box makes Chromium filter its rows; a row read
  // wrong would spoil every row below it.
  it.each([
    ['opaque', false],
    ['with an alpha channel', true],
  ])(
    'reads the size and counts the pixels of each colour of a screenshot %s',
    async (_, omitBackground) => {
      const browser = await chromium.launch();
      try {
        const page = await browser.newPage({
          viewport: { width: 40, height: 30 },
        });
        await page.setContent(
          `<style>
            body { margin: 0 }
            #gradient { height: 10px; background: linear-gradient(30deg, red, blue) }
            #box { width: 10px; height: 5px; background: rgb(1, 2, 3) }
            #rest { height: 15px; background: white }
          </style><div id="gradient"></div><div id="box"></div><div id="rest"></div>`,
        );
        await page.screenshot({ path, omitBackground });
      } finally {
        await browser.close();
      }

      expect(
        readImage(path, [
          [1, 2, 3],
          [3, 2, 1],
        ]),
      ).toEqual({ width: 40, height: 30, counts: [50, 0] });
      expect(
        readImage(path, [[255, 255, 255]]).counts[0],
      ).toBeGreaterThanOrEqual(600);
    },
  );

  it('refuses a PNG of another kind', () => {
    // The signature and the header of an 8-bit grey image, 1 by 1 pixel.
    writeFileSync(
      path,
      Buffer.from(
        '89504e470d0a1a0a0000000d4948445200000001000000010800000000' +
          '00000000',
        'hex',
      ),
    );

    expect(() => readImage(path, [])).toThrow('is no 8-bit RGB or RGBA PNG');
  });
});
