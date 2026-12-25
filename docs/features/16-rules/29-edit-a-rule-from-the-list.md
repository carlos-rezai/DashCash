---
status: in-progress
---
# Edit a rule from the list

## Parent PRD

`prd.md`

## What to build

The **User flow** "Edit a rule" (plan Phase 24; PRD Implementation Decisions
"Renderer components", Testing Decisions; design log Q29, Q31).

- A row's *Edit rule* opens RuleFormModal for that rule through `useDialog`, so a
  save that finishes late closes only the form it was sent from. *Save rule*
  closes the form and the row changes in its place.
- `e2e/edit-rule.spec.ts`, "Edit a rule", RED in this ticket: with one stored
  rule, open Categories, *Edit rule* on its row, a new pattern, *Save rule*; the
  row has the new pattern and the old one is gone, also after `relaunch()`.
- No page creates a rule, so a shared helper in `e2e/test-support/createRule/`
  stores one on Cash (`categoryId: 'cash'`, an invented pattern) through the
  **Bridge** with `rules:create` and relaunches the app, which then reads it at
  start. It returns the relaunched window; `33-delete-a-rule-from-the-list.md`
  uses it too. The rule's row is found by its pattern: with the rule on Cash, a
  cell "Cash" stands in both tables.

The RED step runs only these RuleList **Stories** and this one spec.

**Read**: `RuleList.tsx`, and of `RuleList.stories.tsx`, which this ticket
extends, its setup and its **Story** of the 13 samples. Follow, named parts only
since the file is over 1.000 lines long, `CategoryList.stories.tsx`'s
`OpeningRename`, `RenamingACategory`, `LateRenameKeepsTheNextRename`,
`holdWritesOn` and `finishWrite`. For the flow: `rename-category.spec.ts`,
`openCategories.ts`, `createCategory.ts`, and of `reopen-last-page.spec.ts` the
call of `window.dashcash.invoke`.

Touches no gate file and nothing under `.claude/`: `e2e/` is not a gate file; a
step that seems to need `playwright.config.*`, or any other gate file, stops and
reports it. The issue-loop's agents write both the code and its tests
(`CLAUDE.md`, Tests).

**RED checks.** Before the RED commit, the RED step runs these four on the RED
state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`

The only findings allowed are those caused by a module, export, prop, field or
**Channel** this ticket is still to build: the import or part typecheck cannot
find, the untyped values ESLint reports because of it, and
`not-to-unresolvable`. Every other finding is fixed before the commit, and the
RED report lists the ones left.

## Acceptance criteria

- [ ] A RED commit adds the RuleList **Stories** and `e2e/edit-rule.spec.ts` with
      its helper, and fails on them; the RED checks pass.
- [ ] RuleList **Stories**: *Edit rule* on a row, and on the built-in one, opens the
      form filled with that rule; *Save rule* changes the row in its place, keeps
      the title and closes the form; a change of category changes both counts in
      CategoryList beside it; *Cancel* leaves the table unchanged; a save that
      finishes after another rule's form was opened leaves that form open.
- [ ] End-to-end test for editing a rule in `e2e/` (`e2e/edit-rule.spec.ts`)
      against the **App build**.
- [ ] `npm run verify:full` is green.

## Blocked by

- Blocked by `15-categories-page-columns.md`
- Blocked by `19-create-a-rule-in-main.md`
- Blocked by `28-rule-form-save.md`

## User stories addressed

- User stories 23, 31, 32, 46, 60, 69, 70
