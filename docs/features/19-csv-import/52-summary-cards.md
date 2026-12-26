---
status: open
---
# SummaryStep, the two cards

## Parent PRD

`prd.md`

## What to build

What the **Import** will save beside the rows, and where to, 1:1 with
`ImportWizard.dc.html` (plan Phase 43; PRD Implementation Decisions "Renderer
components"; design log Q30).

`SummaryStep` in `apps/desktop/src/renderer/features/import/SummaryStep/` gains the
prop `accountName: string` and `SummaryStep.styles.ts`. Below the tiles, `--space-6`
apart, a grid of `minmax(0, 7fr) minmax(0, 5fr)`, gap `--space-6`, aligned at the
top, with two Cards of padding `lg`:

- kicker "Rules", title "Rules that will be saved": the 14 px muted line "No new
  rules. Every categorised row matched an existing rule." The list of rules comes
  with 20.
- kicker "Also", title "Recurring and transfers": three 14 px muted lines, 6 px
  apart: "0 payees marked as recurring", "0 transfers linked to your other accounts",
  "Target: Sparkasse Giro" with the account's name.

The zeros are the true counts until 20 and 21, not placeholders. A Card fills the
height it is given; "aligned at the top" means each is as high as its own content.

**Read**: the grid after the tiles of `s4` in
`docs/design/prototype/ImportWizard.dc.html` (grep `noRules`), with
`recurringSummary` and `transferSummary`; `SummaryStep.tsx` and
`SummaryStep.stories.tsx`, which this ticket extends; follow `FileStep.stories.tsx`
for the widths and `FileStep.styles.ts`.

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

- [ ] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [ ] **Stories**: every text of both cards in order, verbatim, 14 px and muted;
      another account's name.
- [ ] **Story**, by position: the widths 7 to 5, 20,4 px between the cards and above
      them, their tops equal and their heights their own; the lines 6 px apart.
- [ ] Ticket 51's **Stories** change only by the new prop.
- [ ] Every prop and every style rule has a **Story** that fails without it; the
      **Accessibility check** passes.
- [ ] Every new assertion was seen failing without its change.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `51-summary-figures.md`

## User stories addressed

- User stories 44, 45, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.
