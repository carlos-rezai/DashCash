---
status: in-progress
---
# The rules hook

## Parent PRD

`prd.md`

## What to build

The one place the renderer reads the stored rules from (plan Phase 10, the hook;
PRD Implementation Decisions "Renderer data"; design log Q32, A2, I1).

`apps/desktop/src/renderer/features/categories/useRules/useRules.tsx`, with
`useRules.test.tsx` and `useRules.stories.tsx` (titled `Features/useRules`):
`useRules()` returns `{ status, rules }` of the rules `CategoriesProvider` reads
since ticket 10. Outside the provider it throws an error naming
`CategoriesProvider`. The two statuses are independent: the rules can be ready
while the categories load or have failed, and the reverse. `useCategories()`
keeps its state. `updateRule` and `deleteRule` join in
`25-update-rule-in-the-provider.md` and `32-delete-rule-in-the-provider.md`.

Every **Story** installs its data with `installFakeCategories` and
`SAMPLE_RULES`.

**Read**: `useCategories.tsx`; follow `useCategories.test.tsx` and, of
`useCategories.stories.tsx`, `CategoriesReader`, `Loading`, `Ready`, `Failed`
and `OneReadAtMount`.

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

- [ ] A RED commit adds the `useRules` unit test and **Stories** and fails on
      them; the RED checks pass.
- [ ] `useRules()` outside the provider throws an error naming
      `CategoriesProvider`.
- [ ] **Stories**: `loading` with no rules while `rules:list` is pending; `ready`
      with the samples in order; `failed` with none when it rejects; the rules
      ready while the categories load, and while they have failed; the categories
      ready while the rules load, and while they have failed; one
      `categories:list` and one `rules:list` in all.
- [ ] The **Stories** of `useCategories` are unchanged and green.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `10-provider-reads-the-rules.md`

## User stories addressed

- User stories 14, 69, 70
