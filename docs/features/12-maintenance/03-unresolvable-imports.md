---
status: in-progress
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

- [ ] A RED commit adds the gate tests, and they fail for want of the rule.
- [ ] `lint:deps` fails on a missing file, on a missing package and on the
      config without `conditionNames`, each time naming the rule.
- [ ] On the repository itself, `conditionNames` temporarily removed makes
      `npm run lint:deps` fail; the Notes record the result.
- [ ] No existing rule is changed or widened.
- [ ] `npm run lint:deps` and `npm run verify` are green.

## Blocked by

None — can start immediately.
