---
status: done
---
# ImportDoneCard, the result

## Parent PRD

`prd.md`

## What to build

The card that says what the **Import** did, 1:1 with `ImportWizard.dc.html` (plan
Phase 52, first half; PRD Implementation Decisions "Renderer components"; design log
Q31, I1). By correction C6 (design log, "Corrections by the human", and E7) a **Kept
duplicate** counts among the rows and only the others as skipped. Its buttons follow in
`71-done-card-buttons.md`; it is in no wizard before `74-wizard-done-card.md`.

`apps/desktop/src/renderer/features/import/ImportDoneCard/` with
`ImportDoneCard.tsx`, `ImportDoneCard.styles.ts` and `ImportDoneCard.stories.tsx`,
titled `Features/ImportDoneCard`:

```ts
type ImportDoneCardProps = {
  newCount: number;
  skippedCount: number;       // the Duplicates not kept
  accountName: string;
};
```

- A Card, padding `lg`, kicker "Import complete", title "Imported 20 rows into
  Sparkasse Giro".
- A row in 14 px and the muted colour, its parts centred and `--space-3` apart: the
  `check` icon at 18 px in the ground's colour, centred in a 32 px square of the
  accent (500), and the sentence:
  - "20 rows are left uncategorised. 5 duplicates were skipped."
  - in the singular "1 row is left uncategorised. 1 duplicate was skipped."
  - without a **New row** "Every row is categorised. 0 duplicates were skipped."

Counts go through `describeCount` or `formatCount`.

**Read**: the block of `done` with `doneTitle` and `doneText` in
`docs/design/prototype/ImportWizard.dc.html` (grep `doneText`); `Card.tsx` in
`apps/desktop/src/renderer/components/Card/`; `describeCount.ts` in
`apps/desktop/src/renderer/utils/describeCount/`; follow `SummaryStep.stories.tsx`.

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
- [x] **Stories**, title and sentence verbatim: 20 rows and 5 duplicates; one of each;
      none of both; 1.234 of both; another account's name.
- [x] **Stories**, measured: the square's size, colour and place, the icon centred in
      it and its colour, the gap; the square kept at 32 px beside a sentence that
      wraps in a narrow card, or, if the prototype's square shrinks there, as it does.
- [x] Every prop and every style rule has a **Story** that fails without it; the
      **Accessibility check** passes.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `60-summary-target.md`

## User stories addressed

- User stories 52, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

- No prototype rule was left out: each rule of the row and of the square changes
  what is seen.
- The prototype's square has no `flex: none`, so it shrinks in a narrow card (about
  29 px wide in a 400 px window, still 32 px high). It is built the same way, and
  `NarrowCard` compares it with the prototype's own row.
- Every assertion was seen failing through a throwaway component with switchable
  defects, deleted before the RED commit, except two guards: "not hovered" (asked
  for by `docs/conventions.md`) and "the font has loaded".
- On the RED state 352 existing **Stories** in 11 files failed too, traced to Vite's
  error overlay for the unresolved `./ImportDoneCard.tsx`; with the new file excluded
  all 1202 passed. With the module built, all 1210 **Stories** in 98 files pass.
- No size **Token** of 32 px existed, so `size.importDoneCardMark` is new.
- No mutation run: `stryker.config.js` covers none of the changed files.
- Changed by `81-duplicates-found-and-kept.md`: the sentence about **Duplicates** says
  how many were found and imported anyway, and the prop `skippedCount` gave way to
  `foundCount` and `keptCount`.
- Changed by `82-no-import-without-a-row.md`: "Every row is categorised." is gone, as
  no **Import** of 0 rows reaches the card any more.
