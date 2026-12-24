---
status: in-progress
---
# A story for `failing` over `pending`

## What to build

The **Fake bridge** promises that `failing` wins over `pending`, but no **Story**
lists one **Channel** in both.

- In `fakeBridge.stories.tsx`, one **Story**: a **Channel** in both lists rejects
  at once, without a release, and its request is recorded.

No shipping code, no change to the **Fake bridge** and no gate file. The
**Story** passes from the start, so there is no RED commit.

## Acceptance criteria

- [x] With the two checks in `invoke` temporarily swapped, the **Story** fails by
      its own assertion, not by the test's time limit. The Notes record it; the
      file is restored.
- [x] `npm run verify` is green.

## Blocked by

None — can start immediately.

## Notes

- The Story and this proof have one author. Each break was made in
  `fakeBridge.ts` for one run of the Stories and then undone; the file is
  unchanged.
- Checks in `invoke` swapped, so pending wins: the new Story fails by its own
  assertion after 145 ms, `expected false to be true` on the `settles` wait.
- Request recorded only after the `failing` check: the new Story fails,
  `expected [] to deeply equal [ { channel: 'app:info', … } ]`.
- A failing Channel answers instead of rejecting: the new Story fails,
  `promise resolved "{ version: '9.8.7' }" instead of rejecting`.
