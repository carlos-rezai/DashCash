---
status: done
---
# Delete and merge from the Categories page

## Parent PRD

`prd.md`

## What to build

The **User flow** "Merge a category" (plan Phase 22; PRD Implementation
Decisions "Renderer components", Testing Decisions; design log Q12, Q17,
Q33).

- A row's *Delete and merge* opens CategoryList's CategoryMergeModal for that
  **Category**. After the merge its row is gone, the **Replacement category**
  stays and carries its counts, and its colour is a **Free colour** again.
- `e2e/merge-category.spec.ts`, "Merge a category", RED in this ticket:
  create a category (`openCategories`, `createCategory`), *Delete and merge*
  on its row, Cash as the replacement, *Delete and merge*; the row is gone
  and Cash stays.

Touches no gate file and nothing under `.claude/`: `e2e/` is not a gate file;
a step that seems to need `playwright.config.*`, or any other gate file,
stops and reports it. The issue-loop's agents write both the code and its
tests (`CLAUDE.md`, Tests).

**RED checks.** Before the RED commit, the RED step runs these four on the
RED state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`

The only findings allowed are those caused by a module or export this
ticket is still to build, or by a part one is still to gain (a parameter, a
prop, a field, a **Channel**; design log I3): the import or part typecheck
cannot find, the untyped values ESLint reports because of it, and
`not-to-unresolvable`. Every other finding is fixed before the commit, and
the RED report lists the ones left.

## Acceptance criteria

- [x] A RED commit adds the CategoryList **Stories** and
      `e2e/merge-category.spec.ts`, and fails on them; the RED checks pass.
- [x] CategoryList **Stories**: *Delete and merge* on a row opens the dialog
      for that category; the merge removes the row, adds its counts to the
      replacement's row, counts one less in the title and closes the dialog;
      *Cancel* leaves the table unchanged; after Groceries is merged away,
      *New category* preselects colour 1; a second merge opens with none
      picked.
- [x] End-to-end test for merging a category in `e2e/`
      (`e2e/merge-category.spec.ts`) against the **App build**.
- [x] `npm run verify:full` is green, all six category and account flows
      included.

## Blocked by

- Blocked by `17-create-from-list.md`
- Blocked by `24-merge-save.md`

## User stories addressed

- User stories 16, 39 (deleting), 46, 51, 53, 65

## Notes

- By keyboard the rename form and the merge dialog can both be open.
  Dismissing either closes both; a write that goes through closes only its
  own, through the optional `onSuccess` both modals gained here (design log
  D1).
