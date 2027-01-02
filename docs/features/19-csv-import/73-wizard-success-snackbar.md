---
status: done
---
# ImportWizard, the success snackbar

## Parent PRD

`prd.md`

## What to build

A stored **Import** is confirmed, verbatim from the prototype, and the confirmation
goes by itself (plan Phase 53, second half; PRD Implementation Decisions "Renderer
data"; design log Q31, I1). Corrections C6 and C8 (design log, "Corrections by the
human", E7 and E11) win over the PRD and the plan: a **Kept duplicate** counts as a row,
and the delay is injectable, so no **Story** waits for it.

In `apps/desktop/src/renderer/features/import/ImportWizard/ImportWizard.tsx`, once an
import is stored: a snackbar in the tone `success` with `autoHide: 6000`, the title
"Imported 20 rows into Sparkasse Giro" and the message

- "20 rows left uncategorised.",
- "1 row left uncategorised." for one,
- "Every row is categorised." without a **New row**.

The counts and the account's name are those of the import that was sent. It shows
also when the user has left the page while the write was pending, and it does not wait
for the re-read of the accounts.

The 6 seconds are a constant of the wizard, which takes no prop for them. The
**Stories** put the wizard into a `SnackbarsProvider` with the `startTimer` of
`holdTimers()`: they read the delay it was given and run the timer themselves.

**Read**: `notify` in the import step of `docs/design/prototype/ImportWizard.dc.html`
(grep `autoHide`); `holdTimers.ts` in
`apps/desktop/src/renderer/test-support/holdTimers/`; `ImportWizard.tsx` and
`ImportWizard.stories.tsx`, which this ticket extends: follow its **Stories** of a stored
import (ticket 72); those with held timers in `useSnackbars.stories.tsx`;
`SuccessAfterTheSenderLeft` in `useSettleWrite.stories.tsx`.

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
- [x] **Stories**: title, message and tone for 20 rows, for one and for none; 21 with
      one **Duplicate** kept; another account's name.
- [x] **Story**: one timer was started, with exactly 6000; the snackbar shows until the
      **Story** runs it and is gone after it. Nothing waits for real.
- [x] **Stories**: the wizard unmounted while the write is pending, then the snackbar;
      a rejected import, no success snackbar.
- [x] The earlier **Stories** of the wizard change only where they list every
      snackbar.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `01-snackbar-auto-hide.md`
- Blocked by `72-wizard-stores-the-import.md`

## User stories addressed

- User stories 53, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

- Prototype rules left out: none. The ticket adds no styling.
- `RejectedImportNotConfirmed` already passes on the code before this ticket.
- Every snackbar and timer assertion was seen failing, on the RED state or
  through temporary changes, all restored: tone `info`; delay 5000; a timer that
  dismisses nothing; the snackbar gone too early; confirmed before the import, at
  the press, after the re-read, or only while mounted; the current choice instead
  of the sent one; a success after a rejection; a timer on the error.
- Not broken: the guard "the wizard gone", which checks the **Story**'s own Leave
  button.
- `ManyRowsConfirmed` is beyond the criteria and follows the PRD's "every count
  through `formatCount`".
- Changed by `82-no-import-without-a-row.md`: the snackbar's "Every row is
  categorised." is gone, as no **Import** of 0 rows is confirmed any more.
