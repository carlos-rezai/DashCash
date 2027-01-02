---
status: done
---
# SummaryStep, the target account

## Parent PRD

`prd.md`

## What to build

The summary names the account once more before anything is stored, and claims nothing
about what 20 and 21 will bring (plan Phase 43; PRD user stories 44 and 45; design log
Q30). Correction C7 (design log, "Corrections by the human", and E10) wins over the PRD,
the plan and the prototype: the cards "Rules that will be saved" and "Recurring and
transfers" are hidden until 20 and 21 fill them.

`SummaryStep` in `apps/desktop/src/renderer/features/import/SummaryStep/` gains the
prop `accountName: string` and `SummaryStep.styles.ts`. Below the tiles, `--space-6`
apart, one line stands alone, without a card: "Target: Sparkasse Giro" with the
account's name, 14 px and muted, the prototype's own line of its card "Recurring and
transfers".

**Read**: `Target:` in `docs/design/prototype/ImportWizard.dc.html` (grep it);
`SummaryStep.tsx` and `SummaryStep.stories.tsx`, which this ticket extends and follows;
design log C7 and E10.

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
- [x] **Stories**: the line verbatim, 14 px and muted, 20,4 px below the tiles;
      another account's name; a long name wrapping inside the step.
- [x] **Story**: the step's whole text is that of the three tiles and this line:
      nothing about rules, recurring items or transfers, and no card.
- [x] Ticket 59's **Stories** change only by the new prop.
- [x] Every prop and every style rule has a **Story** that fails without it; the
      **Accessibility check** passes.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `59-summary-figures.md`

## User stories addressed

- User stories 44, 45, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

- Left out, changing nothing visible: the `gap: 6px` of the prototype card's column,
  which has no second line to set apart once the recurring and transfer lines are
  gone, and with it that column's `display: flex` and `flex-direction: column`. The
  line carries the column's 14 px and muted colour itself.
- Left out, visible in the prototype: the card "Recurring and transfers" with its
  recurring and transfer lines (C7, E10).
- `SummaryStep`'s own column, `--space-6` between the tiles and the line, is the
  wizard's column of `ImportWizard.dc.html`.
- Known and left as in the prototype: no rule breaks a word, so a very long account
  name without spaces runs out of the step.
- Changed by `81-duplicates-found-and-kept.md`: a line about the **Duplicates**, in the
  same `TargetLine` style, stands above the target line when the file holds one.
