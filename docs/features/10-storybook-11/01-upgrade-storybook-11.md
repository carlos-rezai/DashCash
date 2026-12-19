---
status: done
---
# Upgrade Storybook to 11

## What to build

Renovate's PR 21 upgrades every Storybook package from 10.6.10 to 11.0.2.
This ticket takes that upgrade, failing test first, with a targeted
lockfile update instead of Renovate's whole lockfile, and cleans up what
the upgrade makes stale. Storybook 11.0.2's `@storybook/react-vite` no
longer depends on `@joshwooding/vite-plugin-react-docgen-typescript`,
whose `glob ^13.0.1` is the only path to glob 13.0.7 today.

- `gates/advisoryFixes/advisoryFixes.test.ts`: a new **Fixed version** in
  `FIXED_VERSIONS`: package `glob`, fixed version `14.0.6`, advisories
  `GHSA-qxr8-q827-836c` and `GHSA-c6wh-w8c3-cv3g` (both affect glob up to
  14.0.5), dependents `'every entry'`. Update the file's header comment so
  it names glob next to cross-spawn.
- RED: the new entry fails on today's lockfile, which holds
  `node_modules/glob` 13.0.7.
- Pins, exact (`.npmrc` has `save-exact=true`), each in the root
  `package.json`, at 11.0.2 (released 2026-12-03, at least 14 days old on
  the day of building; every newer 11.0.x is younger): `storybook`,
  `@storybook/react-vite`, `@storybook/addon-a11y`,
  `@storybook/addon-mcp`, `@storybook/addon-vitest`,
  `eslint-plugin-storybook`. These are PR 21's pins; take nothing else from
  its branch.
- A targeted lockfile update by name for only these six packages, never a
  whole `npm update` and never PR 21's lockfile. Check with
  `git diff package-lock.json` that nothing else changed beyond what the
  upgrades require (their own `@storybook/*` dependencies, and what they
  add or drop). An entry npm moves that nothing forces, or one younger
  than 14 days where an older one satisfies the range, is set back by hand
  to main's, as in 09 ticket 01; then, with `node_modules` deleted,
  `npm ci` with no flags, and `npm ls` shows nothing invalid or missing.
- `quality/audit-exceptions.json`:
  - remove `GHSA-qxr8-q827-836c` and `GHSA-c6wh-w8c3-cv3g` once
    `npm audit` no longer reports them;
  - `GHSA-c859-jr93-m5j4` and `GHSA-g3hv-75wg-m249` name Storybook's
    react-vite docgen glob as their second path. If that path is gone
    (`npm ls minimatch` reaches the root minimatch only through Stryker),
    rewrite their `reason` to name Stryker alone, keeping `added` and
    `expires`. If npm audit no longer reports one of them, remove it
    instead.
  - Change no other entry.
- `apps/desktop/tsconfig.web.json` and `.storybook/tsconfig.json`: 06's
  design log D8 sets `"skipLibCheck": true` in exactly these two projects
  because every 10.6.x `@storybook/react` ships a misplaced
  `@ts-expect-error` (TS2578 and TS2344). Remove `skipLibCheck` from both;
  if `npm run typecheck` passes, keep the removal and add a line to the end
  of D8 in `docs/features/06-design-system/design-log.md`: its removal
  condition is met by Storybook 11.0.2, dated the day of building. If
  typecheck fails on Storybook's types, put both files back as they were,
  record the errors in the Notes, and leave D8 as it is. Do not touch
  `apps/desktop/tsconfig.node.json` or the root `tsconfig.json`.
- Then `npm run check:audit`, `npm run verify` and `npm run verify:full`
  green on the updated tree, each exit code in the Notes.

No `overrides`, no new audit exception, no code change outside these
files. This ticket approves exactly these gate files:
`gates/advisoryFixes/advisoryFixes.test.ts`,
`quality/audit-exceptions.json`, `apps/desktop/tsconfig.web.json` and
`.storybook/tsconfig.json`. It approves nothing under `.claude/`: the
reviewer's Storybook MCP tool list in `.claude/agents/reviewer.md` is the
human's, and the driver checks it against Storybook 11's endpoint outside
this ticket.

Stop and report, adding no exception, override or code change of your own,
when:

- the lockfile changes beyond the six packages and what their upgrade
  requires;
- `npm audit` reports an advisory without an exception;
- a story, a story test or the Storybook build breaks on Storybook 11 in a
  way that needs a change to a story, a component or Storybook's
  configuration (`.storybook/main.ts`, `.storybook/preview.tsx`);
- **Verify** or the end-to-end run fails at a place outside this ticket's
  files.

## Acceptance criteria

- [x] A RED commit adds glob's **Fixed version** 14.0.6 for
      GHSA-qxr8-q827-836c and GHSA-c6wh-w8c3-cv3g to
      `gates/advisoryFixes/advisoryFixes.test.ts`, and it fails on
      glob 13.0.7.
- [x] `package.json` pins the six Storybook packages exactly at 11.0.2; no
      other pin changes, no `overrides`.
- [x] `git diff package-lock.json` changes only those packages and what
      their upgrade requires; the Notes list the entries that changed.
- [x] `quality/audit-exceptions.json` no longer holds GHSA-qxr8-q827-836c
      or GHSA-c6wh-w8c3-cv3g, the minimatch exceptions name only the paths
      that remain, and `npm run check:audit` is green.
- [x] `skipLibCheck` is gone from `apps/desktop/tsconfig.web.json` and
      `.storybook/tsconfig.json` and D8 records its removal condition met,
      or both files are unchanged and the Notes give the typecheck errors.
- [x] `npm run verify` and `npm run verify:full` are green.

## Blocked by

None — can start immediately.

## Notes

- Lockfile, targeted: `npm install` and `npm update` by name failed with
  ERESOLVE on the six packages' mutual `storybook ^11.0.2` peers, so the
  lockfile's `node_modules/storybook`, `eslint-plugin-storybook` and
  `@storybook/{addon-a11y,addon-mcp,addon-vitest,builder-vite,react,react-dom-shim,react-vite}`
  entries were dropped and `npm install --ignore-scripts` re-resolved
  them; every other entry kept main's version except as listed below.
- Entries changed (version): `storybook`, `@storybook/addon-a11y`,
  `addon-mcp`, `addon-vitest`, `builder-vite`, `react`, `react-vite` and
  `eslint-plugin-storybook` 10.6.10 to 11.0.2; `oxc-parser` and its
  `@oxc-parser/binding-*` and `@oxc-project/types` 0.127.0 to 0.155.0
  (storybook 11 requires `^0.155.0`, published 2026-10-19);
  `@tmcp/session-manager` 0.2.2 to 0.3.1 (2026-10-26) and
  `@tmcp/transport-http` 0.8.6 to 0.9.2 (2026-11-26; npm chose 0.9.3,
  2026-12-15, younger than 14 days, set back by hand to 0.9.2 with its
  registry integrity), both required by `@storybook/addon-mcp` 11.0.2.
  Dropped: `@storybook/react-dom-shim`, `glob` 13.0.7, the docgen plugin
  and its dependencies (`react-docgen`, `recast`, `@babel/*` copies,
  `@types/babel__*`), `@testing-library/*`, `@vitest/expect` 3.2.4 and
  their dependencies, `open` and its helpers, `ts-dedent`, `minipass`,
  `path-scurry`. Nothing was added. `emnapi` entries gained npm's
  `peer` marker only.
- Cleanup: `rm -rf node_modules`, then `npm ci` with no flags, exit 0;
  `npm ls` exit 0. `npm ls minimatch glob` shows glob gone and minimatch
  only through Stryker (10.2.6) and ESLint (11.x).
- Audit: both glob advisories are gone; the two minimatch exceptions now
  name Stryker alone (`added` and `expires` kept); `npm run check:audit`
  exit 0.
- `skipLibCheck` removed from both projects; `npm run typecheck` passes
  on Storybook 11.0.2, so D8 in 06's design log records its removal
  condition met (2026-12-19).
- `npm run verify` exit 0; `npm run build` exit 0; `npm run test:e2e`
  exit 0 (2 passed). No story, component or Storybook configuration
  needed a change.
- Storybook MCP endpoint check (the driver, 2026-12-19): `npm run
  storybook` on the upgraded tree, then a POST of `tools/list` to
  http://localhost:6006/mcp. Storybook 11.0.2's endpoint lists
  `docs-list`, `docs-show`, `docs-show-story`, `stories-preview`,
  `stories-changed`, `stories-find-by-component`, `review-create` and
  `test-run`. `.claude/agents/reviewer.md` still grants
  `mcp__storybook__get-storybook-story-instructions`, which 11.0.2 no
  longer registers; `review-create` and `test-run` are new and not
  granted. `.claude/agents/reviewer.md` is the human's to change (no
  ticket approves `.claude/`), so it is left as it is.
- The human's decision on the reviewer's Storybook tools (2026-12-19):
  removed `mcp__storybook__get-storybook-story-instructions` from
  `.claude/agents/reviewer.md` by hand. `test-run` is deliberately not
  granted (06 D14), and neither is `review-create`, because it creates
  something.
