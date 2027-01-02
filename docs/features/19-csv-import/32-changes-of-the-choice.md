---
status: done
---
# Changes of the choice

## Parent PRD

`prd.md`

## What to build

Another account, column or file gives a new preview (plan Phase 27, first half; PRD
Implementation Decisions "Renderer data"; design log Q29, A4, I1). The choice per
**Duplicate** follows in `33-choice-of-duplicates.md`, answers that come late or fail in
`34-late-and-failed-previews.md`.

`apps/desktop/src/renderer/features/import/useImportPreview/useImportPreview.ts`
returns also:

```ts
mapping: ColumnMapping | null;   // to show: the one chosen, else the answer's
isCurrent: boolean;              // the answer belongs to the choice shown
chooseAccount: (accountId: string) => void;
chooseMapping: (mapping: ColumnMapping) => void;
removeFile: () => void;
startAgain: () => void;
```

- `chooseAccount` and `chooseMapping` change what is shown at once. With a file they
  send a new request with that file, the account and the mapping the user chose, or
  `null` when none was chosen; without one they send nothing.
- `isCurrent` is false from such a change until its answer has arrived, and while a
  chosen file is being read.
- A new file starts with no mapping of its own. A change of the account keeps the
  one the user chose.
- `removeFile` drops the file, its preview and the chosen mapping and keeps the
  account. `startAgain` does the same and goes back to `startAccountId`.

**Read**: `useImportPreview.ts` and `useImportPreview.stories.tsx`, which this ticket
extends and follows; `holdAnswer.ts` in
`apps/desktop/src/renderer/test-support/holdAnswer/`; design log A4.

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
- [x] **Stories**, account: another one without a file sends nothing; with a file,
      one request with the same bytes and `null`, and with the chosen mapping after
      one was chosen.
- [x] **Stories**, mapping: the answer's at first; a chosen one shown at once and
      sent, and its answer's figures after it.
- [x] **Stories**, file: a new one asked for without the old mapping; `isCurrent`
      false while an answer is pending and true after it.
- [x] **Stories**: `removeFile` leaves no file, preview or mapping and the account
      chosen; `startAgain` also goes back to the first account; the file chosen after
      either is asked for with `null`.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `31-refused-files.md`

## User stories addressed

- User stories 9, 35, 49, 77, 78

## Notes

- What the user chose (account, mapping, file) is one value, new with every change,
  and the answer keeps the one it answered. `isCurrent` is whether that is the value
  chosen last. `34-late-and-failed-previews.md` can compare a late answer with it and
  go back to it.
- The bytes of a file are read once, when it is chosen, so a later change sends the
  same ones even if the file on disk has changed since. The **Stories** decide the
  bytes sent, not how often they are read.
- `isCurrent` is false without a file: there is no answer that could belong to the
  choice. No test decides this.
- Since ticket 34, a failure, the answer `null` and a file refused by its name or size
  go back to the last answered choice, so `isCurrent` is true again when there is one,
  and false without one. Before it, `isCurrent` stayed false after a failure or
  `null`, and a refused file left it as it was.
- A change of the account while a file's bytes are still being read sends that file
  once they are read: one request for the choice before the change, one for the
  change. No test decides this.
- While another file's answer is pending, `mapping` shows the last answer's, which
  belongs to the file still shown: the mapping chosen for that file is gone with the
  choice of the new one. No test decides this.
- Left to 34: after a new file failed, a later change still asks about it, and an
  answer that comes late still shows, also after `removeFile` or `startAgain`.
- `accountId` is `startAccountId` until the user chooses one, and again after
  `startAgain`, so it follows a changed `startAccountId` until then, as before. No
  test decides this.
