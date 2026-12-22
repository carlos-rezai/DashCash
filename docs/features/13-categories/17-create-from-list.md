---
status: in-progress
---
# Create a category from the Categories page

## Parent PRD

`prd.md`

## What to build

The **User flow** "Create a category" (plan Phase 16; PRD Implementation
Decisions "Renderer components", Testing Decisions; design log Q18, Q31,
Q33).

- CategoryList owns CategoryFormModal: *New category* opens it, `onClose`
  closes it, and the new row stands at the end of the table at once.
- `e2e/create-category.spec.ts`, "Create a category", RED in this ticket:
  Categories in the **Sidebar**, *New category*, a name, *Create*; the row
  stands after Cash; after `relaunch()` it is still there.
- `e2e/test-support/openCategories/openCategories.ts` and
  `e2e/test-support/createCategory/createCategory.ts`, in the manner of
  `openAccounts` and `createAccount`: they open the **Page** through the
  **Sidebar**, and create a category with a given name through *New
  category*. They get no test of their own (design log Q31).

The CategoryList **Stories** now render inside a `SnackbarsProvider` too.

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
      `e2e/create-category.spec.ts` with its two helpers, and fails on them;
      the RED checks pass.
- [ ] CategoryList **Stories**: *New category* opens the form; *Create* adds
      the row at the end with 0 transactions and 0 rules, counts it in the
      title and closes the form; *Cancel* leaves the table unchanged.
- [ ] End-to-end test for creating a category in `e2e/`
      (`e2e/create-category.spec.ts`), the relaunch included, against the
      **App build**.
- [ ] `npm run verify:full` is green.

## Blocked by

- Blocked by `11-list-on-categories-page.md`
- Blocked by `16-create-save.md`

## User stories addressed

- User stories 20, 26, 27, 58, 65
