---
status: done
---
# ImportWizard, its frame

## Parent PRD

`prd.md`

## What to build

The wizard with its steps on top and its footer below, 1:1 with
`ImportWizard.dc.html` (plan Phase 37, first half; PRD Implementation Decisions
"Renderer components"; design log Q4, Q25, P3, I1, I2). Choosing an account and a
file follows in `52-wizard-file-step.md`. It is on no page before
`56-wizard-on-the-import-page.md`.

`apps/desktop/src/renderer/features/import/ImportWizard/` with `ImportWizard.tsx`,
`ImportWizard.styles.ts` and `ImportWizard.stories.tsx`, titled
`Features/ImportWizard`, and `features/import/index.ts`, which exports ImportWizard
alone. `features/accounts/index.ts` exports `useAccounts` too. No props:
`onNavigate` joins in `75-done-card-navigation.md`, where it is first called.

- One below the other, `--space-6` apart: the Stepper, the step, the footer.
- The step names, "File" and "Preview", are one list. The Stepper, "Step 1 of 2" and
  the next button's label all come from it, so a later ticket adds a step in one
  place.
- The first step is the FileStep with the stored accounts, the first one chosen and
  no file. What it reports does nothing until ticket 52.
- The footer: `--space-4` above it and a hairline in the divider colour; the step
  line, 13 px and faint, takes the room; at the right the primary Button "Preview"
  with `arrowRight` after its label, disabled without a file. Parts `--space-3`
  apart.
- While the accounts load it shows nothing; when their read failed, only the inline
  error Snackbar "Couldn't load your accounts". Without any account the wizard shows
  the empty Target account card and a disabled button.

Every **Story** renders inside the providers the App gives (`SnackbarsProvider`,
`TodayProvider` with 26 Oct 2026, `AccountsProvider`) and installs
`installFakeAccounts` with `answerImport`.

**Read**: `ImportWizard.dc.html` in `docs/design/prototype/`, its outer `div`, the
Stepper and the footer (grep `stepNo`); `Stepper.tsx` in
`apps/desktop/src/renderer/components/Stepper/`; `AccountList.tsx` in
`apps/desktop/src/renderer/features/accounts/AccountList/` for the two read states.
Follow, named parts only since the file is over 1.000 lines long,
`AccountList.stories.tsx`'s `Loading`, `FailedRead` and `renderWithProviders` beside
it.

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
- [x] **Stories**: the sample accounts: the two steps with "File" current, the first
      account chosen, "Step 1 of 2" and the disabled button "Preview"; no account,
      the empty card and the disabled button.
- [x] **Stories**: loading, nothing at all; a failed read, the Snackbar alone.
- [x] **Story**, by position and colour: the three parts 20,4 px apart, the hairline
      over the whole width with 13,6 px below it, the line at the left and the button
      at the right.
- [x] Every style rule has a **Story** that fails without it; the **Accessibility
      check** passes.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `41-file-step.md`

## User stories addressed

- User stories 2, 15, 16, 46, 48, 74, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

`Layout` compares the middle of the step line's text with the button's, not the
middle of its box: without `align-items: center` the box stretches and keeps its
middle while the text moves up. The tolerance is 0,5 px, since 0,05 px is too tight
for the text: it is 0,08 px off with the rule and 8 px off without it.

No prototype rule was left out.
