---
status: done
---
# `lint:deps` covers `gates/`

## What to build

`lint:deps` cruises `apps`, `packages`, `scripts` and `e2e`. An import in
`gates/` that nothing resolves, or a module there that takes a `test-support/`
file into **Shipping code**, is seen by no rule.

- `package.json`: `lint:deps` also names `gates`:
  `depcruise --config .dependency-cruiser.js apps packages scripts e2e gates`.
- `gates/verifyScripts/verifyScripts.test.ts` pins the new command exactly.
- `gates/layerRules/layerRules.test.ts`: `gates` joins the cruised folders, with
  cases for `gates/`: a module that imports a `test-support/` file fails, a test
  that does passes, an import nothing resolves fails.
- `.dependency-cruiser.js` changes only if a comment there names the folders, or
  a rule has to.

The current tree passes with `gates` added (tried on 2026-12-23, no
violations). If it does not any more, stop and report; add no exemption.

This ticket approves exactly these gate files: the `lint:deps` script in
`package.json`, `.dependency-cruiser.js`,
`gates/layerRules/layerRules.test.ts` and
`gates/verifyScripts/verifyScripts.test.ts`.

## Acceptance criteria

- [x] A RED commit changes the pin and adds the cases; the pin fails. A case
      that passes from the start is proved by a temporary break instead.
- [x] A temporary import of a missing file in a module of `gates/` makes `npm
      run lint:deps` fail and name it; restored afterwards. The Notes record it.
- [x] `npm run verify` is green.

## Blocked by

None — can start immediately.

## Notes

The rules in `.dependency-cruiser.js` already cover `gates/`, so its two
`test-support/` cases pass from the start. Each was proved by a temporary break
of `NOT_SHIPPING` in that file, restored afterwards:

| Case in `layerRules.test.ts` | Temporary break | Result |
| --- | --- | --- |
| "forbids a Shipping code file in gates/ to import test-support/" | `^gates/` added to the pattern | failed: expected `[]` to include `error` |
| "allows a gates/ test to import the gates/ test-support/" | `test` taken out of the pattern | failed: `test-support-only-for-tests` on `someGate.test.ts` (the two other cases with a test as importer failed too) |

The proof of the new folder: `gates/renovate/renovate.ts` imported
`../../scripts/missingModule/missingModule.ts`, a file that does not exist.
`npm run lint:deps` exited 1 with `error not-to-unresolvable:
gates/renovate/renovate.ts → ../../scripts/missingModule/missingModule.ts`; the
command without `gates` exited 0 on the same tree. The import was removed
afterwards.

`.dependency-cruiser.js` did not change: no comment there names the cruised
folders, and no rule had to. `README.md` and `docs/quality-gates.md` list no
folders for `lint:deps`.
