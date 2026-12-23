---
status: open
---
# No import cycles

## What to build

`registerAppProtocol.test.ts` reads the source of its own module with a regular
expression, to prove that it does not import `matchAppOrigin` back. A rule for
the whole repository replaces it.

- `.dependency-cruiser.js`: a rule `no-circular`, severity `error`, for every
  module, without exemptions; type-only imports count.
- `gates/layerRules/layerRules.test.ts`: a cycle of two modules fails, one of
  three fails, a type-only cycle fails, and the same modules without the way back
  pass.
- `apps/desktop/src/main/registerAppProtocol/registerAppProtocol.test.ts`: the
  `describe` "the protocol module", with the test "imports nothing from
  matchAppOrigin", goes, with the imports only it used. This ticket is the
  approval to remove that test.

The current tree has no cycle (tried on 2026-12-23). If it has one now, stop and
report.

This ticket approves exactly these gate files: `.dependency-cruiser.js` and
`gates/layerRules/layerRules.test.ts`.

## Acceptance criteria

- [ ] A RED commit adds the cases; the failing cycles fail.
- [ ] Before the old test is removed: with `matchAppOrigin` temporarily imported
      in `registerAppProtocol.ts`, both the old test and `npm run lint:deps`
      fail. The Notes record it.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `07-layer-rules-cover-gates.md` (the same files)
