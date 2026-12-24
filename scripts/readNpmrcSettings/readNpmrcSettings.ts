// npm's own pattern for a line: a [section] header, or a key with its value.
const LINE = /^\[([^\]]*)\]\s*$|^([^=]+)(?:=(.*))?$/;
const COMMENT_OR_BLANK = /^\s*([;#]|$)/;

// A key or a value: in quotes from end to end it loses them, otherwise it ends
// at the first ; or # and keeps any quotes.
function readPart(part: string): string {
  const text = part.trim();
  return /^(["']).*\1$/s.test(text)
    ? text.slice(1, -1)
    : text.replace(/[;#].*/s, '').trim();
}

// The project-wide settings of an .npmrc, read line by line as npm does: a bare
// key means true, the last line of a key wins, and nothing is read below a
// [section] header. Left out: escapes, dotted names, variables and arrays.
export function readNpmrcSettings(npmrc: string): Map<string, string> {
  const settings = new Map<string, string>();
  for (const line of npmrc.split(/[\r\n]+/)) {
    const match = COMMENT_OR_BLANK.test(line) ? null : LINE.exec(line);
    if (match === null) continue;

    const [, section, key = '', value] = match;
    if (section !== undefined) break;
    settings.set(readPart(key), value === undefined ? 'true' : readPart(value));
  }
  return settings;
}
