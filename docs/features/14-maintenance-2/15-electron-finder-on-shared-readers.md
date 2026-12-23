---
status: open
---
# The Electron install finder uses the shared readers

## What to build

`findElectronInstallProblems` in `gates/electronInstall/electronInstall.ts` walks
the jobs and steps of a workflow itself. It uses the readers of
`scripts/readWorkflow/readWorkflow.ts` instead, as the other finders do.

- The commands of a job come from the shared reader. One line per step that runs
  `install-electron` stays one line per step: if the shared command reader would
  change that, read the steps with the shared step reader.
- No message, no order and no result changes, so there is no RED commit.

This ticket approves exactly one gate file,
`gates/electronInstall/electronInstall.ts`.

## Acceptance criteria

- [ ] The finder reads jobs and steps only through `readWorkflow.ts`.
- [ ] `gates/electronInstall/electronInstall.test.ts` is unchanged and green.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `14-one-npmrc-reader.md` (the same file)
