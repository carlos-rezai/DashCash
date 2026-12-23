---
status: in-progress
---
# One gitleaks step

## What to build

`gates/secretScan/secretScan.ts` and `gates/dailyMutation/dailyMutation.ts` each
hold the name of the gitleaks action, and `isGitleaksStep` sits in the second,
although the first is about gitleaks.

- `GITLEAKS_ACTION` and `isGitleaksStep` are in `secretScan.ts` alone;
  `dailyMutation.ts` and both tests import `isGitleaksStep` from there.
- `isGitleaksStep` gets its own cases in `secretScan.test.ts`: the action at any
  version, an action whose name only starts the same, the action without a
  version, a step without `uses`.
- No message and no other check changes.

This ticket approves exactly these gate files: `secretScan.ts` and
`secretScan.test.ts` in `gates/secretScan/`, `dailyMutation.ts` and
`dailyMutation.test.ts` in `gates/dailyMutation/` (its import alone).

## Acceptance criteria

- [x] A RED commit adds the cases; they fail because the export does not exist.
- [x] The action's name is written once in the finders of `gates/`.
- [x] No existing assertion changes.
- [x] `npm run verify` is green.

## Blocked by

None — can start immediately.
