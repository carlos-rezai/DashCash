---
status: in-progress
---
# Refused files

## Parent PRD

`prd.md`

## What to build

A file that is no CSV gives the prototype's error, and a good one removes it (plan
Phase 26, second half; PRD Implementation Decisions "Renderer data"; design log Q27,
A5, I1).

In `apps/desktop/src/renderer/features/import/useImportPreview/useImportPreview.ts`,
through `useSnackbars`, always with the key `import-error` and the tone `error`:

- A name that does not end in ".csv", in any case, is refused without a request; an
  answer `null` is refused too. Both show, verbatim from the prototype: title
  "Couldn't read <name>", message "This isn't a CSV export. Download the CSV from
  your bank's online banking and try again."
- Correction C16 (design log): a ".csv" of more than `MAX_IMPORT_BYTES` of the
  **Contract** is refused without reading it and without a request, with the same title
  and the message "This file is larger than 5 MB, the limit for an import."
- A rejected request, and a file whose bytes the browser cannot read, show the title
  alone.
- After an error `file` and `preview` are what they were before, so a bad file never
  replaces a good one.
- A file read well removes the error and leaves other snackbars.

**Read**: `import-error` in `docs/design/prototype/ImportWizard.dc.html` (grep it);
`useSnackbars.tsx` in `apps/desktop/src/renderer/hooks/useSnackbars/`;
`Notifications.tsx`, `findNotifications.ts`, `waitForSnackbars.ts` and
`OtherSnackbars.tsx` in `apps/desktop/src/renderer/test-support/`;
`useImportPreview.stories.tsx`, which this ticket extends and follows.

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

- [ ] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [ ] **Stories**, title and message: a ".pdf" with no request sent; a ".csv" that
      main answers with `null`.
- [ ] **Stories**, C16: a ".csv" one byte over the limit, title and message with no
      request sent; one of exactly the limit is asked about.
- [ ] **Stories**, title alone: a rejected request; a file whose bytes cannot be
      read, with no request sent.
- [ ] **Stories**: a bad file after a good one keeps the good one and its preview; a
      second bad file replaces the first error; a good file removes the error and
      leaves another snackbar.
- [ ] Ticket 30's **Stories** are unchanged but for the snackbars around them.
- [ ] Every new assertion was seen failing without its change.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `30-file-becomes-a-preview.md`

## User stories addressed

- User stories 11, 12, 13, 14, 77, 78

## Notes

The build lists here what it left out or decided, and why.
