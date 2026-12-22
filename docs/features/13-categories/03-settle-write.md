---
status: in-progress
---
# Settle write hook

## Parent PRD

`prd.md`

## What to build

One hook that locks, sends, reports and closes a write, so every write form
behaves alike (plan Phase 3; PRD Implementation Decisions "Shared helpers
and base styles"; design log Q32). It is the local function `settle` of
AccountFormModal, lifted out.

`apps/desktop/src/renderer/hooks/useSettleWrite/useSettleWrite.ts`, with its
unit test and `useSettleWrite.stories.tsx` (titled `Hooks/useSettleWrite`):

```ts
useSettleWrite(): (
  send: () => Promise<unknown>,
  error: { key: string; title: string },
  onSuccess: () => void,
) => void
```

- While a write is pending, a call does nothing and does not call its
  `send`.
- A success calls `dismissKey(error.key)`, then `onSuccess`.
- A rejection calls `notify({ ...error, tone: 'error' })` and nothing else.
- Either way the lock is released, before `onSuccess` or `notify`.
- `onSuccess` is called also when the component that sent the write has left
  the screen by then, as a merged **Category**'s dialog does.

AccountFormModal uses the hook and drops its `saving` lock, its `settle` and
its own `notify` and `dismissKey`. One hook call serves its save and its
delete, so a pending save still blocks the delete. Its behaviour and its
**Stories** stay unchanged; they are green before and after.

The **Story** renders a small consumer inside a `SnackbarsProvider` and
reads the snackbars as plain text from `useSnackbars()`, not from
SnackbarHost: `hooks/` imports nothing from the **Layers** above tokens.

Touches no gate file and nothing under `.claude/`; a step that seems to
need one stops and reports it. The issue-loop's agents write both the code
and its tests (`CLAUDE.md`, Tests).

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

- [ ] A RED commit adds the unit test and the **Story** and fails on them;
      the RED checks pass.
- [ ] Unit test: `useSettleWrite()` outside a `SnackbarsProvider` throws,
      naming the provider.
- [ ] **Stories**: a success calling `onSuccess` once; a rejection showing
      the error with its key, tone and title and calling nothing; a second
      call while pending not calling its `send`, and one after either
      outcome calling it; a retry that succeeds removing the error; an error
      with another key staying; `onSuccess` called after the sender was
      unmounted.
- [ ] AccountFormModal has no lock, `notify` or `dismissKey` of its own; its
      **Stories** pass unchanged, a pending save still blocking the delete.
- [ ] `npm run verify:full` is green, the three accounts **End-to-end tests**
      included.

## Blocked by

None — can start immediately.

## User stories addressed

- User stories 55, 56, 57, 61, 65
