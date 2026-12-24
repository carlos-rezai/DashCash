---
status: done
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

- [x] A RED commit adds the cases; the failing cycles fail.
- [x] Before the old test is removed: with `matchAppOrigin` temporarily imported
      in `registerAppProtocol.ts`, both the old test and `npm run lint:deps`
      fail. The Notes record it.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `07-layer-rules-cover-gates.md` (the same files)

## Notes

The cycle cases each run on Shipping code, and the cycle of two also on two
tests and two `gates/` modules, since the rule has no exemptions. Each expects
exactly one violation, `no-circular`, `error`, with the modules of the cycle, so
another rule cannot make it pass or go unnoticed.

The cases without the way back pass from the start. With a temporary rule
`no-circular` in `.dependency-cruiser.js`, removed afterwards:

| Temporary `to` of the rule | Result in `layerRules.test.ts` |
| --- | --- |
| `{ circular: true }` | every case passed; `npm run lint:deps` found no violation in the repository |
| `{ circular: true, dependencyTypesNot: ['type-only'] }` | only "forbids a cycle of two modules with type-only imports" failed |
| `{ circular: false }` | every case without the way back failed: `no-circular` on each import of its chain |

The proof, with the rule in place and `import
'../matchAppOrigin/matchAppOrigin.ts';` temporarily added to
`registerAppProtocol.ts`, before the old test was removed. Both exited 1:

```
× imports nothing from matchAppOrigin
  AssertionError: expected [ Array(1) ] to deeply equal []
  + "../matchAppOrigin/matchAppOrigin.ts"

npm run lint:deps
  error no-circular: apps/desktop/src/main/matchAppOrigin/matchAppOrigin.ts →
      apps/desktop/src/main/registerAppProtocol/registerAppProtocol.ts →
      apps/desktop/src/main/matchAppOrigin/matchAppOrigin.ts
x 1 dependency violations (1 errors, 0 warnings).
```

The removed test also matched dynamic imports and re-exports, which no case here
tries. The reviewer made the way back with each in a sample tree with the real
config: static, side-effect and dynamic imports, `export { x } from`,
`export * from`, `export type`, `import type` and `typeof import()`. Each gave
exactly one `no-circular` error; without a way back the tree passed.
