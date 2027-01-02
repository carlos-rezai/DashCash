---
status: done
---
# ImportWizard, mapping on the Preview step

## Parent PRD

`prd.md`

## What to build

Each column the user chooses updates the figures, and nothing can be imported that is
not read (plan Phase 38, second half; PRD Implementation Decisions "Renderer
components"; design log Q14, Q29, A3, A4, I1).

In `apps/desktop/src/renderer/features/import/ImportWizard/ImportWizard.tsx`:

- A column chosen in the mapping goes to the hook's `chooseMapping`. The Select shows
  the choice at once, the figures follow with the answer.
- The primary button is also disabled, on every step, while the answer for the
  current choice is missing (`isCurrent`) and while the preview has an **Unreadable
  row**. On the first step an **Unreadable row** does not disable it: the way to the
  mapping stays open.
- A mapping opened with *Show mapping* stays open when **Unreadable rows** come and
  go. One that only an **Unreadable row** opened folds again after it.
- The chosen mapping is kept while the user goes back and forth.

**Read**: `ImportWizard.tsx` and `ImportWizard.stories.tsx`, which this ticket extends
and follows; `useImportPreview.ts`, its returned type; `chooseOption.ts` and
`holdAnswer.ts` in `apps/desktop/src/renderer/test-support/`; design log A3, A4.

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
- [x] **Stories**: a column chosen, one request with the whole new mapping, and other
      figures and another first value after its answer; the choice kept after going
      back and forth.
- [x] **Stories**, the button: disabled while a new mapping's answer is pending, and
      on the first step while a new account's is; disabled on the Preview step with
      an **Unreadable row**, enabled on the first step.
- [x] **Stories**, the mapping card: opened by the user and still open after the
      **Unreadable rows** are gone.
- [x] **Story**: a failed change shows the title-only error, the Select and the
      figures are those of the last answer, and the button is enabled again.
- [x] Ticket 53's **Stories** are unchanged and green.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `53-wizard-preview-step.md`

## User stories addressed

- User stories 35, 38, 49, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

- None: the ticket adds no styling.
