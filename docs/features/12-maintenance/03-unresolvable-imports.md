---
status: done
---
# lint:deps fails on an import it cannot resolve

## What to build

dependency-cruiser skips an import it cannot resolve, so no layer rule judges
it (11-accounts ticket 04, Notes). Measured on 2026-12-22: the repository has
0 unresolved imports, and 78 once `conditionNames` is removed from
`.dependency-cruiser.js` (`vitest` and `vite/client`), with `lint:deps` still
green. Gate test first.

- `.dependency-cruiser.js`: a `forbidden` rule `not-to-unresolvable`,
  severity `error`, with a comment, from anywhere to
  `{ couldNotResolve: true }`. No exemption, and no other rule changes.
- `gates/layerRules/layerRules.test.ts`:
  - `lint:deps` fails on a tree with a relative import of a missing file, and
    on one with an import of a package that is not installed, and the output
    names `not-to-unresolvable`;
  - `lint:deps` fails when `conditionNames` is removed from the config: a tree
    gets the real config with only that option taken out, and an import that
    needs it to resolve. The same tree passes with the real config. The test
    also fails if it finds no `conditionNames` to remove.
- An existing sample tree that turns out to import something unresolvable by
  accident gets the missing file; no existing expectation changes.

This ticket approves exactly these gate files: `.dependency-cruiser.js` and
`gates/layerRules/layerRules.test.ts`. If `lint:deps` over the repository
reports an unresolved import, stop and report it instead of exempting it.

## Acceptance criteria

- [x] A RED commit adds the gate tests, and they fail for want of the rule.
- [x] `lint:deps` fails on a missing file, on a missing package and on the
      config without `conditionNames`, each time naming the rule.
- [x] On the repository itself, `conditionNames` temporarily removed makes
      `npm run lint:deps` fail; the Notes record the result.
- [x] No existing rule is changed or widened.
- [x] `npm run lint:deps` and `npm run verify` are green.

## Blocked by

None — can start immediately.

## Notes

Proof on the repository, 2026-12-22: with `conditionNames` temporarily removed
from `.dependency-cruiser.js`, `npm run lint:deps` exited 79 with 79 errors and
0 warnings (363 modules, 1294 dependencies cruised), every one of them
`not-to-unresolvable`: imports of `vitest`, and one of `vite/client`. With the
option restored: exit 0, no violations.
