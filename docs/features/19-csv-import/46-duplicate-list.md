---
status: done
---
# DuplicateList, the table

## Parent PRD

`prd.md`

## What to build

Every suspected **Duplicate** is shown, so none is skipped silently (correction C6 of
the design log, "Corrections by the human", and E9; it wins over the PRD, the plan and
the prototype). Added after the plan, beside its Phase 35. The choice per row follows in
`47-duplicate-list-choice.md`; it is on no step before `48-preview-step.md`.

`apps/desktop/src/renderer/features/import/DuplicateList/` with `DuplicateList.tsx`,
`DuplicateList.styles.ts` and `DuplicateList.stories.tsx`, titled
`Features/DuplicateList`. Its one prop so far is `duplicates: DuplicateRow[]`.

The prototype has no such list. It is made of the prototype's own parts alone, by E9: a
Card like "Column mapping" and the table of the wizard's Categories step.

- Without a **Duplicate** it renders nothing.
- A Card, padding `lg`, kicker "Suspected duplicates", title "Skipped unless you import
  them anyway".
- The table on `styles/table`, one row per **Duplicate** in the order given:

  | Column | Content |
  | --- | --- |
  | Date | "25 Oct 2026", through `readIsoDay` and `formatDay`; muted, never wrapped |
  | Merchant · purpose | the merchant and below it the purpose in 12 px and the faint colour |
  | Amount | an Amount, at the right, its head too |

- An empty purpose leaves no second line. Texts show as the bank wrote them.
- All rows show; nothing scrolls inside the card. No column has a width of its own.

Every value is an existing **Theme** token; a step that seems to need a new one stops
and reports.

**Read**: the table with "Merchant · purpose" in
`docs/design/prototype/ImportWizard.dc.html` (grep it); `table.ts` in
`apps/desktop/src/renderer/styles/table/`; `Amount.tsx` in
`apps/desktop/src/renderer/primitives/Amount/`; `readIsoDay.ts` and `formatDay.ts` in
`apps/desktop/src/renderer/utils/`; `fakeImport.ts` in
`apps/desktop/src/renderer/test-support/`; design log E9. Follow
`ColumnMappingCard.stories.tsx` beside it.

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
- [x] **Stories**: the sample's five, with the card's titles, the three heads and every
      text and amount in order; one with an empty purpose; two that are equal, both
      shown; none, nothing at all.
- [x] **Story**: 60 of them, all in the card and the card as high as its table.
- [x] **Stories**, measured: the amounts and their head at the right, the purpose below
      the merchant in its size and colour, the date's colour and its one line in a
      narrow card.
- [x] Every prop and every style rule has a **Story** that fails without it; the
      **Accessibility check** passes.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `02-read-iso-day.md`
- Blocked by `29-fake-import.md`
- Blocked by `44-column-mapping-folded.md`

## User stories addressed

- User stories 26, 60, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

- None: the list uses every rule of the prototype's parts that the ticket asks for.
- The guard that leaves out the element of an empty purpose changes nothing
  visible: an empty element in a flex column has no height, so the `EmptyPurpose`
  **Story** passes without the guard. It stays, because an empty string is absent
  (`CLAUDE.md`, Design). The **Story** does fail on a second line with a height.
