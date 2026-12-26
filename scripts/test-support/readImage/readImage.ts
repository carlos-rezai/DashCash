import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

export type ReadImage = {
  width: number;
  height: number;
  // The number of pixels of each colour asked for, in the same order.
  counts: number[];
};

// Reads a PNG in headless Chromium: its size, and how many of its pixels have
// exactly each of the colours, given as [red, green, blue].
export async function readImage(
  path: string,
  colours: readonly (readonly [number, number, number])[],
): Promise<ReadImage> {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    return await page.evaluate(
      async ({ source, wanted }) => {
        const image = new Image();
        image.src = source;
        await image.decode();
        const { naturalWidth: width, naturalHeight: height } = image;
        const canvas = new OffscreenCanvas(width, height);
        const context = canvas.getContext('2d');
        if (context === null) {
          throw new Error('no 2d context');
        }
        context.drawImage(image, 0, 0);
        const { data } = context.getImageData(0, 0, width, height);
        const counts = wanted.map(() => 0);
        for (let offset = 0; offset < data.length; offset += 4) {
          wanted.forEach(([red, green, blue], index) => {
            if (
              data[offset] === red &&
              data[offset + 1] === green &&
              data[offset + 2] === blue
            ) {
              counts[index] = (counts[index] ?? 0) + 1;
            }
          });
        }
        return { width, height, counts };
      },
      {
        source: `data:image/png;base64,${readFileSync(path, 'base64')}`,
        wanted: colours,
      },
    );
  } finally {
    await browser.close();
  }
}
