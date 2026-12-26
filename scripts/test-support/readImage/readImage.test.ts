import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { describe, expect, it } from 'vitest';
import { readImage } from './readImage.ts';

describe('readImage', { timeout: 30_000 }, () => {
  it('reads the size and counts the pixels of each colour', async () => {
    const folder = mkdtempSync(join(tmpdir(), 'dashcash-read-image-'));
    const path = join(folder, 'sample.png');
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({
        viewport: { width: 40, height: 30 },
      });
      await page.setContent(
        '<style>body { margin: 0 } div { width: 10px; height: 5px; background: rgb(1, 2, 3) }</style><div></div>',
      );
      await page.screenshot({ path });

      expect(
        await readImage(path, [
          [1, 2, 3],
          [255, 255, 255],
          [3, 2, 1],
        ]),
      ).toEqual({ width: 40, height: 30, counts: [50, 1150, 0] });
    } finally {
      await browser.close();
      rmSync(folder, { recursive: true, force: true });
    }
  });
});
