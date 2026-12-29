---
status: done
---
# ImportWizard, choosing account and file

## Parent PRD

`prd.md`

## What to build

On the first step the user picks the account and the file, and the button comes on
once the file is read (plan Phase 37, second half; PRD Implementation Decisions
"Renderer components" and "Renderer data"; design log Q25–Q27, P3, I1).

In `apps/desktop/src/renderer/features/import/ImportWizard/ImportWizard.tsx`:

- The wizard uses `useImportPreview`, started with the first account's id, or ''
  without any, and gives the FileStep its account, file and profile name and its
  callbacks.
- The next button is enabled once there is a file, and disabled again after *Remove*.
  It does nothing until `53-wizard-preview-step.md`.
- The errors of the hook show in the app's snackbars; the wizard adds none.

The **Stories** render the shared `Notifications` of `test-support/` beside the
wizard.

**Read**: `ImportWizard.tsx` and `ImportWizard.stories.tsx`, which this ticket extends
and follows; the type `useImportPreview.ts` returns; `Notifications.tsx` and
`findNotifications.ts` in `apps/desktop/src/renderer/test-support/`; how
`FileCard.stories.tsx` chooses and drops a file.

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
- [x] **Stories**: another account chosen, and it is the one asked for; a file chosen,
      its slot with name, size and "New bank format", and the button enabled; a known
      bank's name in the slot.
- [x] **Stories**: the button still disabled while the first answer is pending;
      *Remove* bringing back the zone and disabling it.
- [x] **Story**: a dropped ".pdf" with its error snackbar, the zone and a disabled
      button.
- [x] Ticket 51's **Stories** are unchanged and green.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `34-late-and-failed-previews.md`
- Blocked by `51-wizard-frame.md`

## User stories addressed

- User stories 10, 11, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

None: this ticket adds no style rule.
