import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

export type Colour = readonly [red: number, green: number, blue: number];

export type ReadImage = {
  width: number;
  height: number;
  // The number of pixels of each colour asked for, in the same order.
  counts: number[];
};

const SIGNATURE_LENGTH = 8;
// Bytes per pixel of the two colour types Chromium writes: RGB and RGBA.
const PIXEL_SIZES: Readonly<Record<number, number | undefined>> = {
  2: 3,
  6: 4,
};

// The PNG filter that predicts a byte from the ones to the left, above and
// above left (Paeth).
function predictPaeth(left: number, above: number, corner: number): number {
  const estimate = left + above - corner;
  const toLeft = Math.abs(estimate - left);
  const toAbove = Math.abs(estimate - above);
  const toCorner = Math.abs(estimate - corner);
  if (toLeft <= toAbove && toLeft <= toCorner) {
    return left;
  }
  return toAbove <= toCorner ? above : corner;
}

function predict(
  filter: number,
  left: number,
  above: number,
  corner: number,
): number {
  switch (filter) {
    case 0:
      return 0;
    case 1:
      return left;
    case 2:
      return above;
    case 3:
      return Math.floor((left + above) / 2);
    case 4:
      return predictPaeth(left, above, corner);
    default:
      throw new Error(`unknown PNG filter ${String(filter)}`);
  }
}

// Reads a PNG as Chromium writes its screenshots (8 bits, RGB or RGBA, not
// interlaced): its size, and how many of its pixels have exactly each of the
// colours. It needs no browser, whose exit is slow on a loaded machine.
export function readImage(path: string, colours: readonly Colour[]): ReadImage {
  const file = readFileSync(path);
  let header = Buffer.alloc(0);
  const data: Buffer[] = [];
  for (let offset = SIGNATURE_LENGTH; offset < file.length;) {
    const length = file.readUInt32BE(offset);
    const type = file.toString('latin1', offset + 4, offset + 8);
    const body = file.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      header = body;
    } else if (type === 'IDAT') {
      data.push(body);
    }
    offset += length + 12;
  }
  const width = header.readUInt32BE(0);
  const height = header.readUInt32BE(4);
  const size = PIXEL_SIZES[header.readUInt8(9)];
  if (size === undefined || header.readUInt8(8) !== 8 || header[12] !== 0) {
    throw new Error(`${path} is no 8-bit RGB or RGBA PNG`);
  }

  const raw = inflateSync(Buffer.concat(data));
  const counts = colours.map(() => 0);
  const stride = width * size;
  let previous = Buffer.alloc(stride);
  for (let y = 0; y < height; y += 1) {
    const start = y * (stride + 1);
    const filter = raw.readUInt8(start);
    const row = Buffer.from(raw.subarray(start + 1, start + 1 + stride));
    for (let x = 0; x < stride; x += 1) {
      const left = row[x - size] ?? 0;
      const above = previous[x] ?? 0;
      const corner = previous[x - size] ?? 0;
      row[x] = (row[x] ?? 0) + predict(filter, left, above, corner);
    }
    for (let x = 0; x < stride; x += size) {
      colours.forEach(([red, green, blue], index) => {
        if (row[x] === red && row[x + 1] === green && row[x + 2] === blue) {
          counts[index] = (counts[index] ?? 0) + 1;
        }
      });
    }
    previous = row;
  }
  return { width, height, counts };
}
