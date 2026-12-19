---
status: in-progress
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

- [ ] A RED commit adds glob's **Fixed version** 14.0.6 for
      GHSA-qxr8-q827-836c and GHSA-c6wh-w8c3-cv3g to
      `gates/advisoryFixes/advisoryFixes.test.ts`, and it fails on
      glob 13.0.7.
- [ ] `package.json` pins the six Storybook packages exactly at 11.0.2; no
      other pin changes, no `overrides`.
- [ ] `git diff package-lock.json` changes only those packages and what
      their upgrade requires; the Notes list the entries that changed.
- [ ] `quality/audit-exceptions.json` no longer holds GHSA-qxr8-q827-836c
      or GHSA-c6wh-w8c3-cv3g, the minimatch exceptions name only the paths
      that remain, and `npm run check:audit` is green.
- [ ] `skipLibCheck` is gone from `apps/desktop/tsconfig.web.json` and
      `.storybook/tsconfig.json` and D8 records its removal condition met,
      or both files are unchanged and the Notes give the typecheck errors.
- [ ] `npm run verify` and `npm run verify:full` are green.

## Blocked by

None — can start immediately.

## Notes
