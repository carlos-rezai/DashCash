---
status: in-progress
---
# Rules in the fake categories

## Parent PRD

`prd.md`

## What to build

The categories' story helper also keeps rules (plan Phase 9; PRD Implementation
Decisions "Renderer data"; design log Q35, A3).

`apps/desktop/src/renderer/test-support/fakeCategories/fakeCategories.ts`:

- `installFakeCategories` takes an option `rules`, none by default, and answers
  `rules:list` with a copy of them, in the order given.
- `categories:merge` also gives the category's rules to the **Replacement
  category**. The `ruleCount`s stay the ones the **Story** gives, added up by a
  merge as today; the helper never counts its rules.
- It exports `SAMPLE_RULES: Rule[]`, store.js's 13 (`rules:` in
  `docs/design/prototype/lib/store.js`) in store.js's order, the **Built-in
  rule** `u0` first, with their ids, patterns, categories and hits; the match
  and the field as the domain's keys.

**Read**: `fakeCategories.ts` and `fakeCategories.stories.tsx`, which this
ticket extends and follows (`AnswersTheCategoriesInOrder`, `AnswersACopy`,
`MergesACategoryIntoItsReplacement`, `IgnoresAMergeOfAnUnknownId`,
`KeepsAPendingCategoriesList`, `RejectsAFailingCategoriesList`).

Touches no gate file and nothing under `.claude/`; a step that seems to need
one stops and reports it. The issue-loop's agents write both the code and its
tests (`CLAUDE.md`, Tests).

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

- [ ] A RED commit adds the helper's **Stories** and fails on them; the RED checks
      pass.
- [ ] **Stories**: `rules:list` empty without the option; the samples in order, as
      a copy; a pending and a failing `rules:list`; after a merge the rules
      naming the replacement; a merge with an unknown id on either side moving
      none.
- [ ] `SAMPLE_RULES` holds store.js's 13 exactly, `u0` alone built in; counted per
      category they give the `ruleCount`s of `SAMPLE_CATEGORIES`.
- [ ] The helper's existing **Stories** and every **Story** that uses it are
      unchanged and green.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `08-rules-list-in-main.md`

## User stories addressed

- User stories 43 (the helper), 69, 70
