const BYTE_ORDER_MARK = [0xef, 0xbb, 0xbf];

// A bank's file is UTF-8, or Windows-1252 when its bytes are not valid UTF-8.
// The whole file is decoded at once, so one late umlaut decides for all of it.
// A file that starts with a byte-order mark is UTF-8 whatever follows: what is
// no UTF-8 in it becomes "�". The UTF-8 decoder drops the mark by itself.
export function decodeCsv(content: Uint8Array): string {
  const isMarked = BYTE_ORDER_MARK.every(
    (byte, place) => content[place] === byte,
  );
  try {
    return new TextDecoder('utf-8', { fatal: !isMarked }).decode(content);
  } catch {
    return new TextDecoder('windows-1252').decode(content);
  }
}
