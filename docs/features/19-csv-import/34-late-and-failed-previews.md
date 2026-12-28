---
status: in-progress
---
# Late and failed previews

## Parent PRD

`prd.md`

## What to build

Only the newest choice counts, and a failed one goes back to the last that was
answered (plan Phase 27, second half; PRD Implementation Decisions "Renderer data";
design log A3, I1). The choice per **Duplicate** is part of it: correction C6 (design
log, "Corrections by the human", and E8), which wins over the PRD and the plan.

In `apps/desktop/src/renderer/features/import/useImportPreview/useImportPreview.ts`:

- Only the newest request counts: an older answer or failure that arrives later
  changes nothing and shows nothing. That holds from the choice on, also while a
  file's bytes are being read.
- When the newest one fails, or its file is refused, the file, the account, the
  mapping and the kept **Duplicates** go back to those of the last answer, `isCurrent`
  is true again and the error of ticket 31 shows. The name in its title is that of the
  file asked for.
- With no last answer, as when the first file fails, there is no file, mapping or kept
  **Duplicate**, and the account chosen stays: a later change of it sends nothing.
- `removeFile` and `startAgain` drop a request still on its way: no late answer and
  no late error.

**Read**: `useImportPreview.ts` and `useImportPreview.stories.tsx`, which this ticket
extends and follows; `holdAnswer.ts` in
`apps/desktop/src/renderer/test-support/holdAnswer/`; design log A3.

Touches no gate file and nothing under `.claude/`. The issue-loop's agents write
both the code and its tests (`CLAUDE.md`, Tests). **Stop and report**, without a
workaround, when a step seems to need a gate file or a change under `.claude/`,
when a failing test looks wrong, or when **Verify** fails outside this ticket's
files.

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
- [x] **Stories**, order: two quick changes answered in the wrong order show the
      newer; an older one that fails after the newer was answered shows no error.
- [x] **Stories**, order, left open by ticket 31: an older good file answered after a
      newer one was refused leaves the newer one's error and does not show its file; an
      older file answered late with `null` shows no error.
- [x] **Stories**, failure: a failed change of the account, of the mapping, of the kept
      **Duplicates** and of the file each go back to the last answer, are current again
      and show their error; a failed change of the account brings back the kept
      **Duplicates** it had reset.
- [x] **Story**: the first file fails after another account was chosen: the account
      stays, and choosing one again sends nothing.
- [x] **Stories**, dropped: `removeFile` while pending, then the late answer, and
      again with a late failure: no file and no error; `startAgain` while pending the
      same.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `33-choice-of-duplicates.md`

## User stories addressed

- User stories 13, 35, 49, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- A file that was overtaken or dropped while its bytes were being read is still sent
  once they have arrived; its answer or failure is ignored. The least code, and "changes
  nothing and shows nothing" holds. No test decides this.
- `removeFile` and `startAgain` leave an error already shown: the ticket only drops what
  is still on its way. No test decides this.
- Seen failing: the new **Stories** on the RED commit, and again with each part of the
  change removed in turn (the newest check for answers and for failures, the account
  kept without an answer, superseding on removal, going back on a refused file). Not
  every single assertion was broken on its own.
