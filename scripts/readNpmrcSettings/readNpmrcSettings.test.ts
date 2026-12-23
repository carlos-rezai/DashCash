import { describe, expect, it } from 'vitest';
import { readNpmrcSettings } from './readNpmrcSettings.ts';

describe('readNpmrcSettings', () => {
  it.each([
    ['a plain line', 'save-exact=true\n', 'true'],
    ['spaces round the =', '  save-exact = true  \n', 'true'],
    ['a value in double quotes', 'save-exact="true"\n', 'true'],
    ['a value in single quotes', "save-exact='true'\n", 'true'],
    ['a key in quotes', '"save-exact"=true\n', 'true'],
    ['a comment after ;', 'save-exact=true ; a note\n', 'true'],
    ['a comment after #', 'save-exact=true # a note\n', 'true'],
    ['a bare key as true', 'save-exact\n', 'true'],
    ['the last line of a key', 'save-exact=true\nsave-exact=false\n', 'false'],
  ])('reads %s', (_name, npmrc, value) => {
    expect(readNpmrcSettings(npmrc)).toEqual(new Map([['save-exact', value]]));
  });

  it('reads every setting by its key, and no line that is only a comment', () => {
    expect(
      readNpmrcSettings(
        '; engine-strict=false\n# a note\nengine-strict=true\n\nfund=false\n',
      ),
    ).toEqual(
      new Map([
        ['engine-strict', 'true'],
        ['fund', 'false'],
      ]),
    );
  });

  it('keeps an = inside a value', () => {
    expect(readNpmrcSettings('node-options=--sample=1\n')).toEqual(
      new Map([['node-options', '--sample=1']]),
    );
  });

  it('reads nothing below a [section]', () => {
    expect(
      readNpmrcSettings(
        'engine-strict=true\n[sample]\nengine-strict=false\nfund=false\n',
      ),
    ).toEqual(new Map([['engine-strict', 'true']]));
  });

  it('reads CRLF line ends', () => {
    expect(
      readNpmrcSettings('engine-strict=true ; a note\r\n\r\nfund=false\r\n'),
    ).toEqual(
      new Map([
        ['engine-strict', 'true'],
        ['fund', 'false'],
      ]),
    );
  });

  it('reads no settings from an empty text', () => {
    expect(readNpmrcSettings('')).toEqual(new Map());
  });
});
