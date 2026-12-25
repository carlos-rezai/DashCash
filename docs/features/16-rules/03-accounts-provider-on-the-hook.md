---
status: done
---
# The accounts provider on the stored list hook

## Parent PRD

`prd.md`

## What to build

`AccountsProvider` in
`apps/desktop/src/renderer/features/accounts/useAccounts/useAccounts.tsx` reads
its list through `useStoredList(listAccounts)`, as ticket 02 did for the
categories (plan Phase 3; PRD Implementation Decisions "Shared helpers and base
styles"; design log Q33, P3). `useAccounts()` keeps its state (`status`,
`accounts`), its three write functions and the way they settle.

**There is no RED commit.** Nothing the user or a **Story** sees changes, so no
test can fail first (design log P3). The driver skips the RED step and its
check for a `, RED` commit; the ticket is one commit,
`feat: [rules] 03 <description>`. The unchanged **Stories** and the two
temporary breaks below prove the change.

No existing test or **Story** changes. The one thing that may be added is a
**Story** to `useAccounts.stories.tsx`, when a break below fails none.

**Read**: `useAccounts.tsx` and `useAccounts.stories.tsx`; follow ticket 02's
change to `useCategories.tsx`, and for a missing **Story** its
`FunctionsKeptWhenTheListChanges`.

Touches no gate file and nothing under `.claude/`; a step that seems to need
one stops and reports it. If a **Story** is added, the same agent wrote the
code and its test, and the Notes say so (`CLAUDE.md`, Tests).

**Checks before the single commit.** With `<files>` the files changed, all four
are clean, with no finding allowed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`

## Acceptance criteria

- [x] The provider has no `loading`, `ready` or `failed` state and no read
      callback of its own.
- [x] The existing **Stories** of `useAccounts`, AccountList, AccountFormModal,
      AccountsPage and the App are unchanged and green.
- [x] Two temporary breaks in the provider, one at a time and each undone, fail
      a **Story** of `useAccounts`: no re-read after a write; a `reRead` that
      changes its identity with the list. If one fails none, add the missing
      **Story** and show it failing under the break. The Notes record which
      **Story** failed and how.
- [x] The four checks above are clean before the commit.
- [x] `npm run verify:full` is green.

## Blocked by

- Blocked by `01-stored-list-hook.md`
- Blocked by `02-categories-provider-on-the-hook.md` (the change to follow)

## User stories addressed

- User stories 64, 69, 70

## Notes

Two temporary breaks in `AccountsProvider`, one at a time, each undone by
editing the file back.

- No re-read after a write (`await reRead()` removed from all three writes):
  9 of the 16 **Stories** of `useAccounts` failed.
  - `CreateReReads`, `UpdateReReads`, `DeleteReReads`: an assertion failed
    (two requests instead of three).
  - `CreateWaitsForTheReRead`, `UpdateWaitsForTheReRead`,
    `DeleteWaitsForTheReRead`: the text "Write: pending" was never found.
  - `FailedReReadSetsFailed`, `FailedReReadAfterUpdateSetsFailed`,
    `FailedReReadAfterDeleteSetsFailed`: the text "Status: failed" was never
    found.
- A `reRead` that changes its identity with the list (the hook's `reRead`
  wrapped in a `useMemo` that depends on `items`): all 16 passed, so none
  covered it. Added `FunctionsKeptWhenTheListChanges`, which failed under the
  break: it expected the three write functions to be "the same" and got
  "another" for each. It passes without the break.

The same agent wrote the code and the added **Story**.
