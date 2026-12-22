---
status: in-progress
---
# Rename a category from the Categories page

## Parent PRD

`prd.md`

## What to build

The **User flow** "Rename a category" (plan Phase 19; PRD Implementation
Decisions "Renderer components", Testing Decisions; design log Q12, Q33).

- A row's *Rename* opens CategoryList's CategoryFormModal for that
  **Category**; *Save* closes it, and the row shows the new name and colour
  in its place. *New category* opens the empty create form again afterwards.
  The colour a recoloured category had is a **Free colour** again.
- `e2e/rename-category.spec.ts`, "Rename a category", RED in this ticket:
  create a category (`openCategories`, `createCategory`), *Rename* on its
  row, a new name, *Save*; the row has the new name and the old name is gone.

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

- [ ] A RED commit adds the CategoryList **Stories** and
      `e2e/rename-category.spec.ts`, and fails on them; the RED checks pass.
- [ ] CategoryList **Stories**: *Rename* on a row opens "Rename category"
      filled with that category; *Save* updates the row in place and closes
      the form; Cash renamed keeps its "Built-in" tag; after Groceries is
      recoloured, *New category* preselects colour 1; *New category* after
      *Rename* opens the empty create form.
- [ ] End-to-end test for renaming a category in `e2e/`
      (`e2e/rename-category.spec.ts`) against the **App build**.
- [ ] `npm run verify:full` is green.

## Blocked by

- Blocked by `17-create-from-list.md`
- Blocked by `20-rename-save.md`

## User stories addressed

- User stories 14, 39 (recolouring), 41, 43, 45, 65
