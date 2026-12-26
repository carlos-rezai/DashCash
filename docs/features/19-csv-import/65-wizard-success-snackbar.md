---
status: open
---
# ImportWizard, the success snackbar

## Parent PRD

`prd.md`

## What to build

A stored **Import** is confirmed, verbatim from the prototype, and the confirmation
goes by itself (plan Phase 53, second half; PRD Implementation Decisions "Renderer
data"; design log Q31, I1).

In `apps/desktop/src/renderer/features/import/ImportWizard/ImportWizard.tsx`, once an
import is stored: a snackbar in the tone `success` with `autoHide: 6000`, the title
"Imported 20 rows into Sparkasse Giro" and the message

- "20 rows left uncategorised.",
- "1 row left uncategorised." for one,
- "Every row is categorised." without a **New row**.

The counts and the account's name are those of the import that was sent. It shows
also when the user has left the page while the write was pending, and it does not wait
for the re-read of the accounts.

The **Story** that sees it go waits its 6 seconds for real; no fake clock and no
shorter time in the shipped code.

**Read**: `notify` in the import step of `docs/design/prototype/ImportWizard.dc.html`
(grep `autoHide`); `ImportWizard.tsx` and `ImportWizard.stories.tsx`, which this
ticket extends: follow its **Stories** of a stored import (ticket 64); the ones with
`autoHide` in `useSnackbars.stories.tsx`; `SuccessAfterTheSenderLeft` in
`useSettleWrite.stories.tsx`.

Touches no gate file and nothing under `.claude/`. The issue-loop's agents write
both the code and its tests (`CLAUDE.md`, Tests). **Stop and report**, without a
workaround, when a step seems to need a gate file, a change under `.claude/` or
styling the prototype lacks, when a failing test looks wrong, or when **Verify**
fails outside this ticket's files. A story time limit that is too short for the
6 seconds is such a case, if only a gate file can raise it.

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
- [ ] **Stories**: title, message and tone for 20 rows, for one and for none; another
      account's name.
- [ ] **Story**: the snackbar still there shortly before its time and gone after it.
- [ ] **Stories**: the wizard unmounted while the write is pending, then the snackbar;
      a rejected import, no success snackbar.
- [ ] The earlier **Stories** of the wizard change only where they list every
      snackbar.
- [ ] Every new assertion was seen failing without its change.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `01-snackbar-auto-hide.md`
- Blocked by `64-wizard-stores-the-import.md`

## User stories addressed

- User stories 53, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.
