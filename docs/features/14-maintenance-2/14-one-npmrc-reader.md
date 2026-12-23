---
status: in-progress
---
# One reader for `.npmrc`

## What to build

Two gates read `ignore-scripts` from `.npmrc` in two ways:
`gates/electronInstall/electronInstall.ts` with a regular expression that misses
quotes, a bare key and a later line that wins, and
`gates/installScripts/installScripts.test.ts` with a reader of its own.

- `scripts/readNpmrcSettings/readNpmrcSettings.ts`, with its test: the reader of
  the install-script gate, moved as it is. It takes the text and returns the
  settings by key.
- Both gates use it; the regular expression and the local reader go. The Electron
  install finder's message stays.

This ticket approves exactly these gate files: `electronInstall.ts` and
`electronInstall.test.ts` in `gates/electronInstall/`, and
`gates/installScripts/installScripts.test.ts`.

## Acceptance criteria

- [x] A RED commit adds the tests: those of the reader fail because it does not
      exist, the new ones of the Electron finder at their assertion.
- [x] The reader's cases: spaces round `=`, single and double quotes, a comment
      after `;` or `#`, a bare key as `true`, the last line of a key winning,
      nothing below a `[section]`, CRLF, an empty text.
- [x] The Electron finder also names `ignore-scripts="true"` and a bare
      `ignore-scripts`, and nothing when a later line sets it to `false`. Its
      existing cases stay unchanged.
- [x] The assertions of the install-script gate stay unchanged.
- [x] `npm run verify` is green.

## Blocked by

None — can start immediately.

## Notes

- Trial: with `value.join('=')` cut down to the first part, "keeps an = inside a value" fails (`--sample` for `--sample=1`); restored.
