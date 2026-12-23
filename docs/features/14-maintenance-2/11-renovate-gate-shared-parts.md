---
status: in-progress
---
# The Renovate gate shares its repeated parts

## What to build

`gates/renovate/renovate.ts` writes the same two things several times: the
`packageRules` that are records, and a `fail` function that adds a violation on
`renovate.json`.

- One local function reads the package rules of a config.
- One local way to collect violations, used by every finder of the file that has
  its own `fail` today.
- Nothing else changes: the exported function, every message and the order of the
  violations stay.

No behaviour changes, so there is no RED commit. This ticket approves exactly
one gate file, `gates/renovate/renovate.ts`; `gates/renovate/renovate.test.ts`
stays as it is.

## Acceptance criteria

- [x] Neither the filter nor the `fail` function is written twice.
- [x] `gates/renovate/renovate.test.ts` is unchanged and green.
- [x] `npm run verify` is green.

## Blocked by

None — can start immediately.

## Notes

- `readRules` reads the package rules, `startViolations` returns a list and its
  `fail`. The title check keeps its own `push`: its subject is the title, and it
  had no `fail`.
- Old and new were compared once, with a throwaway script outside the
  repository, on `renovate.json` and on broken variants of it (keys removed,
  wrong types, rules removed, moved, copied or not records, several faults at
  once, other `.nvmrc` texts): 10200 inputs, 6603 of them with more than one
  violation, the same violations in the same order on every one. All 26 messages
  given to `fail` appeared.
