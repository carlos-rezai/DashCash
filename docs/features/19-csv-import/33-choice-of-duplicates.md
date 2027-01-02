---
status: done
---
# The choice per duplicate

## Parent PRD

`prd.md`

## What to build

The hook holds which **Duplicates** the user imports anyway and asks for the figures
that follow (correction C6 of the design log, "Corrections by the human", E7 and E8; it
wins over the PRD and the plan). Added after the plan, beside its Phase 27. The wizard
uses it from `55-wizard-duplicates.md` on.

`apps/desktop/src/renderer/features/import/useImportPreview/useImportPreview.ts`
returns also:

```ts
keptDuplicates: readonly number[];                  // places, as chosen
chooseDuplicates: (places: readonly number[]) => void;
```

- `chooseDuplicates` takes the whole new choice, shows it at once and sends one request
  with the same file, account and mapping. `isCurrent` is false until its answer has
  arrived. Two quick choices each start from the one shown, not from the one answered.
- While the preview shown belongs to another file, account or mapping than the one
  chosen, or there is none, `chooseDuplicates` changes nothing and sends nothing: its
  places are those of the old list. A change to the kept **Duplicates** alone does not
  block the next one.
- Every other request carries `[]`: another account and another column reset the choice
  at once, another file with its answer, like the rest of what it changes. `removeFile`
  and `startAgain` leave none. Which rows are suspected depends on all three, so an old
  place could name a row the user never saw.

**Read**: `useImportPreview.ts` and `useImportPreview.stories.tsx`, which this ticket
extends and follows (its **Stories** of a chosen mapping); `fakeImport.ts` in
`apps/desktop/src/renderer/test-support/`; design log E7 and E8.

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
- [x] **Stories**: none kept at first; one kept, shown at once, sent with the same
      bytes, account and chosen mapping, and then the new figures; a second one kept
      while the first answer is pending, sent with both; one given back.
- [x] **Stories**, resets: another account, another column and another file each show
      and send `[]`; `removeFile` and `startAgain` leave none.
- [x] **Stories**, an old list: a **Duplicate** chosen while the answer for another
      account, another column and another file is pending changes and sends nothing, and
      one chosen after that answer is sent; one chosen without a file does nothing.
- [x] Ticket 32's **Stories** are unchanged and green.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `32-changes-of-the-choice.md`

## User stories addressed

- User stories 26, 35, 49, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- Another file chosen while a choice of **Duplicates** is unanswered: until the file's
  answer, `keptDuplicates` are those of the preview shown, not the unanswered ones, as
  the mapping falls back to the preview's. Places and figures then always belong
  together, also when the earlier answer arrives meanwhile. No test decides this.
- "Another account or mapping" is the choice's own value: a mapping chosen again, or the
  start account named after it was only implied, blocks `chooseDuplicates` until it is
  answered. No test decides this.
- Left to ticket 34: only the newest request counts, dropped requests, and going back to
  the last answer after a failure. Until then a failed choice of **Duplicates** stays
  shown, and `isCurrent` stays false.
