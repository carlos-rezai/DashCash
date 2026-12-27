// A bank's file is UTF-8, or Windows-1252 when its bytes are not valid UTF-8.
// The whole file is decoded at once, so one late umlaut decides for all of it.
// The UTF-8 decoder drops a byte-order mark by itself.
export function decodeCsv(content: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(content);
  } catch {
    return new TextDecoder('windows-1252').decode(content);
  }
}
