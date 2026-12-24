---
status: done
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
- Review fix: the reader departs from "moved as it is" in two points, because texts that make npm skip install scripts passed both gates. Only a line that is npm's `[name]` header ends the reading; any other line starting with `[` is a key. A comment behind a quoted value leaves the quotes on.
- A line is split by npm's own pattern, so one with a U+2028 or U+2029 behind its `=` is passed over, as npm does.
- A `;` or `#` inside quotes is kept when the quotes go from end to end of the key or value, and ends it otherwise, as in npm.
- The Electron install finder names every `ignore-scripts` value but `false`.
- npm also reads `ignore-scripts` as on from forms that neither gate notices, as before this ticket: `ignore-scripts[]=…`, a `[ignore-scripts]` section, a dotted key such as `ignore-scripts.x=null`, a variable in the name, and an escape, quotes or a list inside a quoted key.
- Two lines the Electron install finder named before and no longer does: `ignore-scripts=true` below a section header, which npm does not read, and `ignore-scripts=true` with a later `ignore-scripts=false`, which npm overrides. The old expression matched both, and so by chance also named a file in which one of the forms above turns the setting on, such as `[ignore-scripts]` with `ignore-scripts=true` below it, or `ignore-scripts=true`, `ignore-scripts=false` and `ignore-scripts.x=null`. Accepted by the user: the loss takes either kind of line together with one of those forms.
