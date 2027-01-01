---
status: done
---
# BalanceCheckNotice

## Parent PRD

`prd.md`

## What to build

The warning when the bank's balance and DashCash's differ, 1:1 with
`ImportWizard.dc.html` (plan Phase 34; PRD Implementation Decisions "Renderer
components"; design log Q19).

`apps/desktop/src/renderer/features/import/BalanceCheckNotice/` with
`BalanceCheckNotice.tsx`, `BalanceCheckNotice.styles.ts` and
`BalanceCheckNotice.stories.tsx`, titled `Features/BalanceCheckNotice`. Its one prop
is `check: ImportPreview['balanceCheck']`.

- Without a check, or when both numbers are equal, it renders nothing.
- Else a box with a hairline in the warning colour on the warning tint, padding
  `--space-4`, its parts at the top and `--space-3` apart: the `alert` icon, 18 px,
  in the warning colour and 2 px lower; beside it, in 14 px and 2 px apart:
  - "Balance check: difference of −1,50 €" at weight 500, stated less calculated,
    through `formatCents`;
  - muted: "The CSV states 1.529,60 € on 25 Oct 2026; DashCash calculates 1.531,10 €
    for that date. You can import anyway and correct the balance on the account
    page."
- The day comes through `readIsoDay` and `formatDay`. The difference is worked out in
  **Cents** through the domain (`computeBalanceCorrection` gives entered less
  balance), never as a float.

The prototype's class `blueprint` gives the box its border and square corners; its
`position: relative` changes nothing visible.

**Read**: the box with `class="blueprint"` in
`docs/design/prototype/ImportWizard.dc.html` (grep it); `readIsoDay.ts` and
`formatDay.ts` in `apps/desktop/src/renderer/utils/`; `formatCents.ts` and
`balanceToday.ts` in `packages/domain/src/`; follow `WarningTone` and `expectIcon` in
`apps/desktop/src/renderer/components/Snackbar/Snackbar.stories.tsx` (named parts
only, it is almost 1.000 lines long).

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
- [x] **Stories**: the sample's check with both texts, verbatim; a positive
      difference; equal balances and `null` each rendering nothing.
- [x] **Stories**: the border, the ground, the icon's colour, size and place, and the
      gaps, measured; the second text wrapping beside the icon in a narrow box.
- [x] Every prop and every style rule has a **Story** that fails without it; the
      **Accessibility check** passes.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `02-read-iso-day.md`
- Blocked by `29-fake-import.md`

## User stories addressed

- User stories 28, 30, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

Left out, no **Story** failing without them:

- `position: relative` of `blueprint`.
- `display: flex` of the icon's wrapper: the wrapper is a flex item and the Icon
  a block, so the layout is the same.

Kept without a failing **Story**, as this ticket names them: the parts at the top
(`align-items: flex-start`; the texts are the tallest part, and the icon keeps its
own height) and the square corners (`border-radius` from `size.radius`, design log
D13 of the design system; a `div` has none anyway).

Test fix after the review of pull request 46, under the human's standing approval for
test fixes that keep a check equally strict or stricter: `expectRestingColour` looks a
text up as written, and the **Story** passes the message with its no-break spaces.
