---
status: done
---
# PreviewStep, unreadable rows

## Parent PRD

`prd.md`

## What to build

Rows that cannot be read are named, and the mapping that causes them is open (plan
Phase 36; PRD Implementation Decisions "Renderer components"; design log Q29). What is
an **Unreadable row** follows correction C1 (design log, "Corrections by the human", E1
and E2): never a line outside the table, and always a damaged one inside it.

In `apps/desktop/src/renderer/features/import/PreviewStep/PreviewStep.tsx`, when the
preview has an **Unreadable row**:

- the inline error Snackbar "Couldn't read 3 of 25 rows" with the message "Check the
  column mapping, or the file for a stray semicolon. Lines 3, 7 and 9." (correction
  C18) names every number of `unreadableLines`, consecutive ones joined: "Line 17.",
  "Lines 17 and 21–23.", "Lines 2–26."; a line number has no thousands separator, as in
  an editor. The Snackbar stands right above the mapping card, `--space-6` from its
  neighbours and below the suspected **Duplicates** when both show. Counts go through
  `formatCount`; it has no action and no close button;
- the mapping is open, for a known bank too, whatever `mappingShown` says. Without an
  **Unreadable row** `mappingShown` decides again.

**Read**: `PreviewStep.tsx` and `PreviewStep.stories.tsx`, which this ticket extends
and follows; `Snackbar.tsx` in `apps/desktop/src/renderer/components/Snackbar/`.
Named parts only, since the file is over 1.000 lines long: `RuleList.stories.tsx`'s
`RulesFailed` and `renderErrorReference` in
`apps/desktop/src/renderer/features/categories/RuleList/`.

Touches no gate file and nothing under `.claude/`. The issue-loop's agents write
both the code and its tests (`CLAUDE.md`, Tests). **Stop and report**, without a
workaround, when a step seems to need a gate file, a change under `.claude/` or
styling the prototype lacks, when a failing test looks wrong, or when **Verify**
fails outside this ticket's files.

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

- [x] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [x] **Stories**: 3 of 25 rows with a known bank and `mappingShown` false, the
      Snackbar's two texts and the table open; every row unreadable; 1 of 1.234 rows.
- [x] **Stories**, C18, the whole message: one line; two apart; two consecutive; single
      lines and a run mixed; every row; a line number over 1000.
- [x] **Story**, by position: the list of **Duplicates**, the Snackbar and the mapping
      in this order, 20,4 px apart.
- [x] **Story**: the last **Unreadable row** gone, no Snackbar and the mapping folded
      again.
- [x] The **Stories** of tickets 48 and 49 are unchanged and green.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `49-preview-step-pending-rows.md`

## User stories addressed

- User stories 37, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

None: the prototype has no Snackbar for **Unreadable rows**, so there is no rule of
its own to leave out.
