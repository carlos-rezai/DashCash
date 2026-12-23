---
status: open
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

- [ ] With the two checks in `invoke` temporarily swapped, the **Story** fails by
      its own assertion, not by the test's time limit. The Notes record it; the
      file is restored.
- [ ] `npm run verify` is green.

## Blocked by

None — can start immediately.
