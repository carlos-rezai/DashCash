---
status: in-progress
---
# Stories for what the category provider keeps

## What to build

Two things the categories provider does are pinned by no **Story** (13's refactor
plan, Further Notes): it does not re-read the list after a rejected write, and
its three save functions keep their identity when the list changes.

In `useCategories.stories.tsx`:

- After a rejected create, update and merge, no second `categories:list` request
  is sent, and the categories on screen stay. Wait long enough that a re-read
  would have been sent: the existing two animation frames, no new kind of wait.
- `createCategory`, `updateCategory` and `mergeCategory` are the same functions
  before and after a write that changed the list, and after a failed re-read. The
  **Story** first checks that the list, or the status, did change.

No shipping code and no gate file changes. The **Stories** pass from the start,
so there is no RED commit; each is proved by a temporary break.

## Acceptance criteria

- [x] With the provider temporarily changed to re-read after a rejected write
      too, the **Story** of each of the three writes fails, at the check on the
      requests.
- [x] With its functions temporarily built anew with every read, the identity
      **Story** fails for each of the three.
- [x] The Notes record each break and its result; the provider is restored.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `02-save-of-a-merged-category.md`

## Notes

- The file's own wait is `pause(SETTLE_MS)`, not two animation frames; the
  stories use it. Break 1c shows it is long enough.
- Stories: `Rejected{Create,Update,Merge}DoesNotReRead`,
  `FunctionsKeptWhenTheListChanges` and `FunctionsKeptAfterAFailedReRead`. The
  last two write with update: the fake gives a created category the id `c101`,
  which this file's data already uses.
- Each break below was made in `useCategories.tsx` alone and undone:
  - 1a, re-read after any rejected write: the three `DoesNotReRead` stories fail
    at the requests.
  - 1b, the same for create, update or merge alone: only that write's story
    fails, at the requests.
  - 1c, that re-read sent two animation frames after the rejection: all three
    fail at the requests. In the whole file the previous story's late re-read
    also lands on the next fake, so this was confirmed with the three run alone.
  - 1d, a rejected write empties the list without a read: the three fail at the
    names (the older `Rejected…Rejects` stories too).
  - 2, `createCategory`, `updateCategory` or `mergeCategory` alone built anew
    with every read: both `FunctionsKept` stories fail, naming that function.
  - 3, no re-read after a successful write: both `FunctionsKept` stories fail at
    their first check, the changed list and `Status: failed`.
