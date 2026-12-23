---
status: done
---
# Saving a category that no longer exists shows the error

## What to build

The rule of ticket 01, for the categories: a rename or a recolour of a
**Category** that was merged away while the save was pending succeeds today
without storing anything. It must show the error and never report success.
Failing **Story** first.

- `updateCategory` in `apps/desktop/src/main/db/` throws `Refused
  categories:update: no such category` when the id names no category, and
  writes nothing. Its comment follows.
- `installFakeCategories` does the same: its `categories:update` rejects for an
  unknown id. Its comment follows. `categories:merge` keeps ignoring unknown
  ids, in main and in the fake.
- The form disappears with its category, as today. The error must show although
  the form that sent the save has left the screen; the settle write hook already
  promises that.

This ticket approves changing two existing tests, to pin the new rule exactly:

- in `updateCategory.test.ts`, "changes nothing and succeeds for $case" (an
  unknown id, an empty id, an id in other case) becomes a refusal that writes
  nothing, all three cases kept;
- in `fakeCategories.stories.tsx`, `IgnoresAnUpdateOfAnUnknownId` becomes a
  rejection that changes nothing.

No other existing assertion changes. If one fails, stop and report it. No gate
file changes.

## Acceptance criteria

- [x] A RED commit adds the tests, each failing at its assertion.
- [x] `updateCategory` throws for the three ids and leaves the stored rows as
      they were; an update of a stored category still works, Cash included.
- [x] A **Story** of CategoryList with the snackbars: a rename held with
      `pending`, the category merged away meanwhile, the rename released; the
      error "Couldn't save the changes" shows, the category does not come back,
      and nothing reports a success.
- [x] The same for a recolour, the name unchanged.
- [x] `npm run verify:full` is green.

## Blocked by

- Blocked by `01-edit-of-a-deleted-account.md` (the same rule, settled there)

## Notes

Temporary breaks, each restored afterwards:

- `updateCategory.test.ts`, the rows unchanged after `toThrow`: with
  `updateCategory` recolouring every row before it throws, all three refusal
  cases failed at that check.
- An update of Cash is covered: with `updateCategory` skipping built-in rows,
  "renames and recolours the Built-in category, which stays built in" failed.
- The fake putting the category back before it rejects:
  `RefusesAnUpdateOfAnUnknownId` failed. The names in the list of both
  CategoryList stories failed only when, as well, `CategoriesProvider` re-read
  after a failed save: it does not re-read today, so the break in the fake alone
  never reaches the list and both stories stay green.
