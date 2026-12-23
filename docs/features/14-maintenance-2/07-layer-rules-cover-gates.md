---
status: open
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

- [ ] A RED commit changes the pin and adds the cases; the pin fails. A case
      that passes from the start is proved by a temporary break instead.
- [ ] A temporary import of a missing file in a module of `gates/` makes `npm
      run lint:deps` fail and name it; restored afterwards. The Notes record it.
- [ ] `npm run verify` is green.

## Blocked by

None — can start immediately.
