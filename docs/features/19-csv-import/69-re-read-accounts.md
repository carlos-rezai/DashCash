---
status: done
---
# Re-reading the accounts

## Parent PRD

`prd.md`

## What to build

After an **Import** every balance in the app can be read again (plan Phase 51; PRD
Implementation Decisions "Renderer data"; design log Q31). The wizard calls it from
`72-wizard-stores-the-import.md` on.

`useAccounts()` in `apps/desktop/src/renderer/features/accounts/useAccounts/` gains
`reReadAccounts: () => Promise<void>`:

- It reads `accounts:list` again, resolves once that has settled and never rejects.
- Until then the old list and the status stay as they are. A failed read sets the
  status `failed`, as the re-read after a create does.
- It is the same function through every render, like its neighbours.

It uses the re-read the hook's writes already have and adds no second one.

**Read**: `useAccounts.tsx`; `useStoredList.ts` in
`apps/desktop/src/renderer/hooks/useStoredList/`; `useAccounts.stories.tsx`, which
this ticket extends: follow its `CreateWaitsForTheReRead`, `FailedReReadSetsFailed`
and `FunctionsKeptWhenTheListChanges`.

Touches no gate file and nothing under `.claude/`. The issue-loop's agents write
both the code and its tests (`CLAUDE.md`, Tests). **Stop and report**, without a
workaround, when a step seems to need a gate file or a change under `.claude/`,
when a failing test looks wrong, or when **Verify** fails outside this ticket's
files.

**RED checks.** Before the RED commit, the RED step runs these five on the RED
state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`
- `npm run test:stories`, the full story suite

The only findings allowed are those caused by a module, export, prop, field or
**Channel** this ticket is still to build: what typecheck cannot find, the
untyped values ESLint reports because of it, `not-to-unresolvable`, and in the
story suite this ticket's own new **Stories** and files that cannot load because
of such an import. A **Story** these criteria change counts as new. Every other
finding is fixed before the commit, and the RED report lists the ones left.

## Acceptance criteria

- [x] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [x] **Stories**: a call sends a second `accounts:list` and shows the changed
      account; it is pending until the read has settled, the old list shown.
- [x] **Story**: a failed re-read resolves and sets the status `failed`.
- [x] `FunctionsKeptWhenTheListChanges` covers the new function too; the other
      existing **Stories** are unchanged and green.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify:full` is green.

## Blocked by

- Blocked by `51-wizard-frame.md`

## User stories addressed

- User stories 59, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- `reReadAccounts` is the `reRead` of `useStoredList` as it is, which already
  keeps its identity and never rejects; no wrapper was added.
- `FunctionsKeptWhenTheListChanges` passed for the new function on the RED state
  (undefined equals undefined). It was seen failing with a temporary version that
  made a new function on each render.
- The new **Stories**' later assertions were seen failing by breaking
  `useAccounts.tsx` and `useStoredList.ts` temporarily: nothing sent, resolved
  early, never resolved, back to loading, old list cleared, wrong status after
  success with the old list kept after a failure, and old list kept after
  success.
- No mutation run: `stryker.config.js` covers none of the changed files.
