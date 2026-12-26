import { describe, expect, it } from 'vitest';
import * as utils from '../index.ts';
import { formatFileSize } from './formatFileSize.ts';

// formatFileSize: a number of bytes in KB of 1.024 bytes, always with one
// decimal, in German notation, with a normal space before "KB".

describe('formatFileSize', () => {
  it.each([
    { bytes: 0, text: '0,0 KB' },
    { bytes: 2048, text: '2,0 KB' },
    { bytes: 8602, text: '8,4 KB' },
  ])('writes $bytes bytes as "$text"', ({ bytes, text }) => {
    expect(formatFileSize(bytes)).toBe(text);
  });

  it('counts 1.024 bytes to a KB, not 1.000', () => {
    expect(formatFileSize(5120)).toBe('5,0 KB');
  });

  it('rounds up to the nearest decimal', () => {
    // 9,765625 KB
    expect(formatFileSize(10_000)).toBe('9,8 KB');
  });

  it.each([
    { bytes: 1_024_000, text: '1.000,0 KB' },
    { bytes: 1_073_741_824, text: '1.048.576,0 KB' },
  ])('keeps a large size in KB, $bytes bytes as "$text"', ({ bytes, text }) => {
    expect(formatFileSize(bytes)).toBe(text);
  });

  it('is re-exported by the barrel', () => {
    expect(utils.formatFileSize).toBe(formatFileSize);
  });
});
