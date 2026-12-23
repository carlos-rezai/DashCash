---
status: open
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

- [ ] With the provider temporarily changed to re-read after a rejected write
      too, the **Story** of each of the three writes fails, at the check on the
      requests.
- [ ] With its functions temporarily built anew with every read, the identity
      **Story** fails for each of the three.
- [ ] The Notes record each break and its result; the provider is restored.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `02-save-of-a-merged-category.md`
