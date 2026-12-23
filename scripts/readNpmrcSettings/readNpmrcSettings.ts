// The project-wide settings of an .npmrc as npm reads them: ini lines with
// optional spaces and quotes, a comment after ; or #, a bare key meaning true,
// the last line of a key winning, and nothing below a [section] header.
export function readNpmrcSettings(npmrc: string): Map<string, string> {
  const settings = new Map<string, string>();
  for (const line of npmrc.split(/[\r\n]+/)) {
    const text = line.replace(/[;#].*$/, '').trim();
    if (text.startsWith('[')) break;
    if (text === '') continue;

    const [key = '', ...value] = text
      .split('=')
      .map((part) => part.trim().replace(/^(["'])(.*)\1$/, '$2'));
    settings.set(key, value.length === 0 ? 'true' : value.join('='));
  }
  return settings;
}
