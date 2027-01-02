---
status: done
---
# SummaryStep, the figures

## Parent PRD

`prd.md`

## What to build

The last step's figures, 1:1 with `ImportWizard.dc.html` but for the tile about rules
(plan Phase 42; PRD Implementation Decisions "Renderer components"; design log Q17,
Q30). Correction C7 (design log, "Corrections by the human", and E10) wins over the PRD,
the plan and the prototype: the step has three tiles, and nothing on it names rules
until 20 brings them. The target account follows in `60-summary-target.md`; it is in no
wizard before `61-wizard-summary-step.md`.

`apps/desktop/src/renderer/features/import/SummaryStep/` with `SummaryStep.tsx` and
`SummaryStep.stories.tsx`, titled `Features/SummaryStep`. Its one prop so far is
`preview: ImportPreview`; **Today** comes from `useToday()`.

The StatTiles in `StatTileRow`:

| Label | Value | Hint |
| --- | --- | --- |
| Spending · Oct to date | this month's spending as negative `cents`, so red | "vs 441,20 € in September (58,80 € less)" |
| Income · Oct to date | this month's income as `cents` | "vs 500,00 € in September" |
| Left uncategorised | `newCount` through `formatCount`, tone `warning` above 0 | Finish later from the sidebar |

- The months come from **Today**: the short form in the labels, the long one of the
  month before in the hints, both through `formatMonthName`.
- The difference is a positive amount with "less", or "more" when this month's
  spending is above the last; equal months read "0,00 € less". It is worked out in
  **Cents**, never as a float, and never shown as -0.
- Both amounts of the spending tile come from a new domain function, approved by the
  human during the build: `packages/domain/src/import/compareSpending/compareSpending.ts`
  with `compareSpending(current: Cents, previous: Cents): { spent: Cents; difference:
  Cents; isMore: boolean }`. `current` and `previous` are the months' spending as
  `sumMonths` gives it, 0 or above. `spent` is `current` as a negative amount, 0 and
  never -0 for no spending; `difference` is the distance between the two, never
  negative and never -0; `isMore` is true only when `current` is above `previous`.
- Until 20 every **New row** is uncategorised: a true count, so its tile stays.

**Read**: the grid of `s4` with `spendHint` and `incomeHint` in
`docs/design/prototype/ImportWizard.dc.html` (grep them); `formatMonthName.ts` in
`apps/desktop/src/renderer/utils/`; `useToday.ts` in
`apps/desktop/src/renderer/hooks/useToday/`; `PreviewStep.tsx`; follow
`PreviewStep.stories.tsx`.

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
- [x] A second RED commit adds the unit tests of `compareSpending` and fails on them:
      less, more and equal spending, and no spending in this month, in the last and in
      either, with 0 told apart from -0.
- [x] The mutation run over `compareSpending.ts` alone, with `--mutate`, leaves no
      surviving mutant.
- [x] **Stories**: the sample with every label, value and hint in order, the spending
      in red, "Left uncategorised" 20 in the warning tone; exactly these three tiles,
      sharing the row's width equally, and no text about rules.
- [x] **Stories**, the hint: more than last month; equal months; no spending in
      either.
- [x] **Stories**: a **Today** in January naming "Jan" and "December"; no **New row**,
      0 without the tone; 1.234 of them.
- [x] Every prop has a **Story** that fails without it; the **Accessibility check**
      passes.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `03-month-names.md`
- Blocked by `05-stat-tile-row.md`
- Blocked by `48-preview-step.md`

## User stories addressed

- User stories 41, 42, 43, 44, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

- `compareSpending` was approved by the human during the build: the spending tile
  needs the spending as a negative amount and the distance between the two months,
  no domain function fitted (`computeBalanceCorrection` is about balances), and money
  math does not belong in the component.
- Left out, changing nothing visible: the `hint-size` attributes, the design tool's
  placeholders.
- Left out, visible in the prototype: the tile "Rules to save" and the cards "Rules
  that will be saved" and "Recurring and transfers" (C7, E10). The latter card's
  "Target:" line is `60-summary-target.md`'s. The four named columns give way to
  `StatTileRow`, one equal column for each tile.
- Not as in the prototype: the months come from **Today**, not the fixed "Oct" and
  "September", and the difference reads "more" when this month's spending is higher.
- Shown failing on their own by temporary changes: width and left of tiles 2 and 3,
  "December" in January's spending hint, and the two type assertions (`npm run
  typecheck`). Their runtime `expect(…).toBe(true)` lines cannot fail at run time:
  the check is the type of each constant.
- Test fix after the review of pull request 46, under the human's standing approval for
  test fixes that keep a check equally strict or stricter: `expectRestingColour` looks a
  text up as written, and the **Story** passes both amounts with their no-break space.
- `83-hide-the-way-to-uncategorised.md` removed the hint of "Left uncategorised" until 22.
