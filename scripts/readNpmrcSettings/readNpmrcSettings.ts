// npm's own pattern for a line: a [section] header, or a key with its value.
const LINE = /^\[([^\]]*)\]\s*$|^([^=]+)(?:=(.*))?$/;
const COMMENT_OR_BLANK = /^\s*([;#]|$)/;
const VARIABLE = /\$\{[^${}?]+\??\}/g;
const UNESCAPED_DOT = /(?<!\\)\./;

function readLines(npmrc: string) {
  return npmrc.split(/[\r\n]+/).flatMap((line) => {
    const match = COMMENT_OR_BLANK.test(line) ? null : LINE.exec(line);
    if (match === null) return [];
    const [, section, key = '', value] = match;
    return [{ section, key, value }];
  });
}

// A key, a value or a section name as npm reads it. A part in quotes from end to
// end keeps any ; or # in it and is read as JSON, single quotes taken off first.
// Every other part ends at the first ; or #, and so keeps the quotes that stand
// before a comment. npm also reads backslash escapes in such a part; this reader
// keeps the backslash.
function readPart(part: string): string {
  const text = part.trim();
  if (!/^(["'])(.*\1)?$/s.test(text)) {
    return text.replace(/[;#].*$/s, '').trim();
  }
  const json = text.startsWith("'") ? text.slice(1, -1) : text;
  try {
    return String(JSON.parse(json));
  } catch {
    return json;
  }
}

// The project-wide settings of an .npmrc as npm reads them: ini lines with
// optional spaces and quotes, a comment after ; or #, a bare key meaning true,
// the last line of a key winning, and nothing below a [section] header.
export function readNpmrcSettings(npmrc: string): Map<string, string> {
  const settings = new Map<string, string>();
  for (const { section, key, value } of readLines(npmrc)) {
    if (section !== undefined) break;
    settings.set(readPart(key), value === undefined ? 'true' : readPart(value));
  }
  return settings;
}

// The names npm can set without a plain line of that name: it makes an object,
// which counts as true, of the name of a [section] header or of a dotted key,
// and it drops an empty ${VARIABLE} from a name. The values are not looked at.
export function readNpmrcIndirectNames(npmrc: string): string[] {
  return readLines(npmrc).flatMap(({ section, key }) => {
    const spelled = readPart(section ?? key);
    const name = spelled.replace(VARIABLE, '');
    const parts = name.split(UNESCAPED_DOT);
    const isIndirect =
      section !== undefined || parts.length > 1 || name !== spelled;
    // npm passes over __proto__ in a dotted name.
    return isIndirect
      ? parts.filter((part) => part !== '__proto__').slice(0, 1)
      : [];
  });
}
