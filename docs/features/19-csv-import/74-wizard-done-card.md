---
status: done
---
# The done card, and "Import a CSV" end to end

## Parent PRD

`prd.md`

## What to build

A stored **Import** ends on the done card, and the whole **User flow** runs against
the built app (plan Phase 54, first part; PRD Implementation Decisions "Renderer
components" and Testing Decisions; design log Q31, Q34, A7, A8, I1). Corrections C1, C2
and C6 (design log, "Corrections by the human", E7 and E13) win over the PRD and the
plan: the files are like Postbank's, and the suspected **Duplicates** are seen.

- `apps/desktop/src/renderer/features/import/ImportWizard/ImportWizard.tsx`: once an
  import is stored, the ImportDoneCard stands alone in place of the wizard: no
  Stepper, no step, no footer. Its counts and its account's name are those of the
  import that was sent, a **Kept duplicate** among the rows, whatever the re-read of the
  accounts gives: a failed one does not hide the card. Its three buttons do nothing until
  `75-done-card-navigation.md` and `76-import-another-file.md`.
- `e2e/import-csv.spec.ts`, the end-to-end test of "Import a CSV", written RED here:
  1. create an account; on the Import **Page** choose the first file, sent as
     Windows-1252; the slot says "New bank format";
  2. on the Preview step see an umlaut in the mapping's "First row" and in the column
     chosen for the merchant, "Rows in file" without the lines around the table, go on,
     import and see the done card with its number of rows;
  3. after `relaunch()` import a second, overlapping file: "<account's name> detected"
     in the slot, the overlapping rows listed under "Suspected duplicates" and counted
     under "Duplicates skipped", and the done card with only the new ones.
- Two fixtures in UTF-8, `fixtures/import-csv-first.csv` and
  `fixtures/import-csv-overlapping.csv`: Postbank's **Header row** verbatim (design log,
  "Corrections by the human"), above it invented lines with account details, a period
  and a balance, below the rows a "Kontostand" line. The rows are invented, in the
  bank's notation ("25.10.2025", "-6,80"), an umlaut in the first one, and hold no real
  name and no IBAN. All their days are in the past, and no assertion reads a date of the
  real clock.

The test sends the first file through Playwright's `setInputFiles` with a name and a
buffer it encodes itself as `latin1`.

**Read**: `ImportWizard.tsx` and `ImportWizard.stories.tsx`, which this ticket
extends: follow its **Stories** of a stored import (tickets 72, 73); the props of
`ImportDoneCard.tsx`; `e2e/edit-rule.spec.ts`, the one to follow; `createAccount.ts`,
`openAccounts.ts` and `waitOutSplash.ts` in `e2e/test-support/`; design log A7, A8, E13.

Touches no gate file and nothing under `.claude/`; `e2e/` and `fixtures/` are no gate
files. The issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests). **Stop and report**, without a workaround, when a step seems to need a gate
file such as `playwright.config.*`, a change under `.claude/` or styling the
prototype lacks, when a failing test looks wrong, or when **Verify** fails outside
this ticket's files.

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
report lists the ones left. The RED step also runs the new end-to-end test alone, on
an **App build** of the RED state, and names the step at which it fails: the done
card.

## Acceptance criteria

- [x] A RED commit adds the **Stories**, the end-to-end test and the fixtures and
      fails on them; the RED checks pass.
- [x] **Stories**: the done card alone after an import, no Stepper and no footer; its
      counts and account those of the import sent, with another account chosen, and with
      one **Duplicate** kept, 21 rows and 4 skipped; the card shown after a failed
      re-read.
- [x] **Story**: a rejected import shows no card.
- [x] The end-to-end test for "Import a CSV" in `e2e/` passes against the
      **App build**.
- [x] `npm run check:data-files` passes with the two fixtures.
- [x] The earlier **Stories** of the wizard change only in what shows after a stored
      import.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify:full` is green.

## Blocked by

- Blocked by `56-wizard-on-the-import-page.md`
- Blocked by `66-commit-saves-the-bank-profile.md`
- Blocked by `67-commit-keeps-a-corrected-balance.md`
- Blocked by `71-done-card-buttons.md`
- Blocked by `73-wizard-success-snackbar.md`

## User stories addressed

- User stories 39, 52, 59, 70, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

- The column and `--space-6` gap of the outer div in `ImportWizard.dc.html`, around
  the done card: the card stands alone, so they change nothing.
- Changed by `81-duplicates-found-and-kept.md`: the end-to-end test reads
  "Duplicates", "2 found" and "0 imported anyway" in place of "Duplicates skipped", and
  the done card says how many **Duplicates** were found and imported anyway: with one
  kept, 21 rows, "5 duplicates found · 1 imported anyway".

The issue-loop's agents wrote both the code and its tests.
