---
status: open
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

- [ ] Neither the filter nor the `fail` function is written twice.
- [ ] `gates/renovate/renovate.test.ts` is unchanged and green.
- [ ] `npm run verify` is green.

## Blocked by

None — can start immediately.
