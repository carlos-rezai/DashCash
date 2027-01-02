---
status: done
---
# ImportDoneCard, its buttons

## Parent PRD

`prd.md`

## What to build

What the user does next, 1:1 with `ImportWizard.dc.html` (plan Phase 52, second half;
PRD Implementation Decisions "Renderer components"; design log Q31, I1).

`ImportDoneCard` in `apps/desktop/src/renderer/features/import/ImportDoneCard/` gains
three props, each `() => void`: `onDashboard`, `onReview`, `onAnother`. Below the
sentence a row of Buttons, `--space-2` apart, that wraps in a narrow card:

| Label | Variant, icon | Shown | Reports |
| --- | --- | --- | --- |
| Go to dashboard | primary, `dashboard` | always | `onDashboard` |
| Review uncategorised | secondary, `inbox` | with a **New row** | `onReview` |
| Import another file | ghost, `upload` | always | `onAnother` |

**Read**: the row after `doneText` in `docs/design/prototype/ImportWizard.dc.html`
(grep `hasUncat`); `Button.tsx` in `apps/desktop/src/renderer/primitives/Button/`;
`ImportDoneCard.tsx` and `ImportDoneCard.stories.tsx`, which this ticket extends and
follows.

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
- [x] **Stories**: the three buttons in order with label, variant and icon; without a
      **New row** the first and the last alone.
- [x] **Stories**: each button reporting once, and only its own callback.
- [x] **Story**, by position: the gaps in one line, and the row wrapping in a narrow
      card with the same gap between its lines.
- [x] Ticket 70's **Stories** change only by the new props.
- [x] Every prop and every style rule has a **Story** that fails without it; the
      **Accessibility check** passes.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `70-done-card-result.md`

## User stories addressed

- User stories 54, 55, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

- None left out: each of the three rules of the prototype's row changes what shows.

- Every new assertion was seen failing: the labels on the RED state, the later ones
  through a temporary version of `ImportDoneCard.tsx` with switchable defects,
  restored before the RED commit. The exception is the guard "the font has loaded".
- `83-hide-the-way-to-uncategorised.md` removed *Review uncategorised* and `onReview` until 22.
