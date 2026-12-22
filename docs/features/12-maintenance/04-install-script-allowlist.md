---
status: done
---
# npm's install-script allowlist

## What to build

`npm ci` warns that esbuild has an install script nobody reviewed. npm's own
**Install-script allowlist** records which packages may run one. Read in the
documentation shipped with npm 11.21.3 (`npm help install-scripts`, `npm help
config`) on 2026-12-22:

- `allowScripts` in the project's `package.json` holds the approvals;
- `strict-allow-scripts=true` in `.npmrc` turns a script that is not covered
  from a warning into a failed install. The allowlist alone does not promise
  that in this npm version;
- an optional dependency for another operating system is not flagged, so
  fsevents, which is macOS only, needs no entry;
- the root project's own `postinstall` and `prepare` are not covered by it.

Build:

- `gates/installScripts/installScripts.test.ts`, first: `allowScripts` in the
  root `package.json` is exactly `{ "esbuild": true }`; `.npmrc` sets
  `strict-allow-scripts=true`; `.npmrc` sets neither `ignore-scripts=true`
  nor `dangerously-allow-all-scripts=true`.
- `package.json`: `"allowScripts": { "esbuild": true }`, written with `npm
  install-scripts approve --no-allow-scripts-pin esbuild`. By name, the
  human's decision: a new package is refused until approved, and an esbuild
  update from Renovate is not.
- `.npmrc`: `strict-allow-scripts=true`.
- `README.md`, gates table: a row "Install scripts only from approved
  packages", tool "npm `allowScripts`, strict", runs in CI, feature 12.
- `docs/quality-gates.md`, Rollout: a line for 12 maintenance, naming the
  unresolved-import rule and the install-script allowlist.

This ticket approves exactly these gate files: `.npmrc`,
`gates/installScripts/installScripts.test.ts` and, in `package.json`, the
`allowScripts` field. If `npm install-scripts ls` lists a package other than
esbuild, stop and report it.

## Acceptance criteria

- [x] A RED commit adds the gate test, and it fails.
- [x] `npm install-scripts ls` lists nothing.
- [x] With `node_modules` deleted, `npm ci` with no flags succeeds, prints no
      install-script warning and leaves `package-lock.json` unchanged.
- [x] With esbuild's approval temporarily removed, a clean `npm ci` fails and
      names esbuild; restored afterwards. The Notes record the output.
- [x] The README row and the quality-gates line are there.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `03-unresolvable-imports.md` (the quality-gates line names its
  rule)

## Notes

The clean installs ran in a fresh local clone outside the repository, with this
ticket's `package.json` and `.npmrc`, because a running dev app was using the
repository's own `node_modules`. Node 24.23.0, npm 11.21.3, Windows.

| `package.json` | `.npmrc` | `npm ci` |
| --- | --- | --- |
| esbuild approved | strict | exit 0, no install-script warning, `package-lock.json` unchanged; `npm install-scripts ls` prints "No packages with unreviewed install scripts." |
| no `allowScripts` | strict | exit 1, `ESTRICTALLOWSCRIPTS`: "1 package(s) have install scripts not covered by allowScripts: esbuild@0.28.2"; nothing installed |
| no `allowScripts` | not strict | exit 0 with the warning "1 package has install scripts not yet covered by allowScripts: esbuild@0.28.2", as before this ticket |
