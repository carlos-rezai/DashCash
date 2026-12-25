---
status: in-progress
---
# deleteRule in the provider

## Parent PRD

`prd.md`

## What to build

A deleted rule is gone and its category counts one less at once (plan Phase 27;
PRD Implementation Decisions "Renderer data"; design log Q32, A2).

In `apps/desktop/src/renderer/features/categories/`:

- `api/deleteRule/deleteRule.ts`, with its unit test against a stubbed
  **Bridge** (`stubBridge`): `deleteRule(id: string)` calls
  `window.dashcash.invoke('rules:delete', { id })` and returns its promise.
- `useRules()` gains `deleteRule(id: string): Promise<void>`: it deletes the rule
  and then re-reads both lists exactly as `updateRule` does. It is the same
  function after the lists change.

**Read**: `useRules.tsx`; of `useRules.stories.tsx`, which this ticket extends,
ticket 25's **Stories** of `updateRule`, the ones to follow; `deleteAccount.ts`
and `deleteAccount.test.ts` in the accounts' `api/`.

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

- [ ] A RED commit adds the `api/deleteRule` unit test and the `useRules`
      **Stories** and fails on them; the RED checks pass.
- [ ] `deleteRule` in `api/` sends one request on `rules:delete` with the id alone
      and returns the **Bridge**'s promise itself.
- [ ] **Stories**: the write, then `rules:list`, then `categories:list`; the rule
      gone and its category's count one less; the promise pending until both
      re-reads have settled; a rejected write rejecting without a re-read, the
      rule kept; `deleteRule` the same function after the lists change.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `25-update-rule-in-the-provider.md`
- Blocked by `31-fake-rule-delete.md`

## User stories addressed

- User stories 37, 69, 70
