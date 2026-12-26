---
status: open
---
# Snackbars that hide themselves

## Parent PRD

`prd.md`

## What to build

`notify` of `useSnackbars` takes an optional `autoHide` in milliseconds, after
which that snackbar goes by itself (plan Phase 1; PRD Implementation Decisions
"Shared helpers and base styles"; design log Q35). Nothing in the app passes it
yet: `65-wizard-success-snackbar.md` does.

In `apps/desktop/src/renderer/hooks/useSnackbars/useSnackbars.tsx`:

- The store's `SnackbarItem` gains `autoHide?: number`, with a comment like its
  neighbours.
- After that time the snackbar with that id, and only that one, is dismissed, as
  store.js's `notify` does it. One that replaced it under the same key has its own
  time, or none.
- Without `autoHide` nothing changes. A timer left when the provider goes changes
  nothing and logs nothing.

The **Stories** wait for real, with times of a few hundred milliseconds; no fake
clock.

**Read**: `notify` in `docs/design/prototype/lib/store.js` (grep `notify(t)`);
`useSnackbars.stories.tsx` beside the hook, which this ticket extends; follow its
`SameKeyReplaces` and `DismissRemoves`.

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
of such an import. Every other finding is fixed before the commit, and the RED
report lists the ones left.

## Acceptance criteria

- [ ] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [ ] **Stories**: a snackbar shown until its time and gone after it; one without
      `autoHide` kept; only the timed one gone while others stay.
- [ ] **Stories**, replaced by key: a new one before the old one's time keeps its
      own full time; a new one without `autoHide` stays for good.
- [ ] **Story**: one dismissed before its time changes nothing later.
- [ ] The existing **Stories** of `useSnackbars` and `useSettleWrite` are unchanged
      and green.
- [ ] Every new assertion was seen failing without its change.
- [ ] `npm run verify:full` is green.

## Blocked by

None, can start immediately.

## User stories addressed

- User stories 53, 77, 78

## Notes

The build lists here what it left out or decided, and why.
