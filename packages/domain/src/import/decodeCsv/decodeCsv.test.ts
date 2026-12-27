import { describe, expect, it } from 'vitest';
import { decodeCsv } from './decodeCsv.ts';

// The bytes of a bank's file as text (design log Q9, correction C2): UTF-8, or
// Windows-1252 when the bytes are not valid UTF-8, without a byte-order mark.
// Every byte is written out as a number, so no encoder vouches for the decoder.

const BYTE_ORDER_MARK = [0xef, 0xbb, 0xbf];

// "ckerei Kamps"
const AFTER_THE_UMLAUT = [
  0x63, 0x6b, 0x65, 0x72, 0x65, 0x69, 0x20, 0x4b, 0x61, 0x6d, 0x70, 0x73,
];
const BAECKEREI_UTF_8 = [0x42, 0xc3, 0xa4, ...AFTER_THE_UMLAUT];
const BAECKEREI_WINDOWS_1252 = [0x42, 0xe4, ...AFTER_THE_UMLAUT];

describe('decodeCsv', () => {
  describe('keeps the umlaut of "Bäckerei Kamps"', () => {
    it.each([
      { encoding: 'UTF-8', bytes: BAECKEREI_UTF_8 },
      { encoding: 'Windows-1252', bytes: BAECKEREI_WINDOWS_1252 },
    ])('in $encoding', ({ bytes }) => {
      expect(decodeCsv(Uint8Array.from(bytes))).toBe('Bäckerei Kamps');
    });
  });

  describe('reads every umlaut and "ß" in Windows-1252', () => {
    it.each([
      { letter: 'ä', byte: 0xe4 },
      { letter: 'ö', byte: 0xf6 },
      { letter: 'ü', byte: 0xfc },
      { letter: 'Ä', byte: 0xc4 },
      { letter: 'Ö', byte: 0xd6 },
      { letter: 'Ü', byte: 0xdc },
      { letter: 'ß', byte: 0xdf },
    ])('"$letter"', ({ letter, byte }) => {
      expect(decodeCsv(Uint8Array.of(byte))).toBe(letter);
    });
  });

  describe('reads "€"', () => {
    it.each([
      { encoding: 'UTF-8', bytes: [0xe2, 0x82, 0xac] },
      { encoding: 'Windows-1252', bytes: [0x80] },
    ])('in $encoding', ({ bytes }) => {
      expect(decodeCsv(Uint8Array.from(bytes))).toBe('€');
    });
  });

  it('drops the byte-order mark of a UTF-8 text', () => {
    const content = Uint8Array.from([...BYTE_ORDER_MARK, ...BAECKEREI_UTF_8]);

    expect(decodeCsv(content)).toBe('Bäckerei Kamps');
  });

  // Correction C15: the mark decides, whatever bytes follow it.
  it('reads a text with a byte-order mark as UTF-8, a Windows-1252 umlaut in it as "�"', () => {
    const content = Uint8Array.from([
      ...BYTE_ORDER_MARK,
      ...BAECKEREI_WINDOWS_1252,
    ]);

    expect(decodeCsv(content)).toBe('B\uFFFDckerei Kamps');
  });

  it('reads a byte-order mark alone as an empty text', () => {
    expect(decodeCsv(Uint8Array.from(BYTE_ORDER_MARK))).toBe('');
  });

  it('reads plain ASCII', () => {
    // "Betrag;-86,40"
    const content = Uint8Array.of(
      ...[0x42, 0x65, 0x74, 0x72, 0x61, 0x67, 0x3b],
      ...[0x2d, 0x38, 0x36, 0x2c, 0x34, 0x30],
    );

    expect(decodeCsv(content)).toBe('Betrag;-86,40');
  });

  it('reads no bytes as an empty text', () => {
    expect(decodeCsv(Uint8Array.of())).toBe('');
  });

  it('reads a long text as Windows-1252 when only its last byte is an umlaut', () => {
    // Longer than any part of the file a check might stop after.
    const length = 200_000;
    const content = new Uint8Array(length + 1).fill(0x61);
    content[length] = 0xe4;

    expect(decodeCsv(content)).toBe(`${'a'.repeat(length)}ä`);
  });
});
