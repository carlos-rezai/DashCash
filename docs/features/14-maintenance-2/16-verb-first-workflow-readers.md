---
status: open
---
# The workflow readers have verb-first names

## What to build

`docs/conventions.md`: a function's name starts with a verb. In
`scripts/readWorkflow/readWorkflow.ts`:

| Today | Then |
| --- | --- |
| `workflowFiles` | `listWorkflowFiles` |
| `triggers` | `readTriggers` |
| `jobSteps` | `readJobSteps` |
| `stepIndex` | `findStepIndex` |
| `jobCommands` | `readJobCommands` |
| `chainedCommands` | `splitChainedCommands` |
| `jobsRunning` | `findJobsRunning` |

`readWorkflow` keeps its name. Only names change, in the module, its test and its
callers; the `describe` titles that name a function follow. There is no RED
commit.

This ticket approves the change of these names, and nothing else, in the files
under `gates/` that import the module: in `dailyMutation/`, `dailyRun/`,
`electronInstall/`, `pullRequestMutation/`, `pullRequestSandbox/`,
`pullRequestWorkflow/`, `pushWorkflow/`, `ruleset/`, `secretScan/`,
`test-support/withJobSteps/`, `verifyScripts/` and `workflows/`.

## Acceptance criteria

- [ ] None of the old names is left in `scripts/` or `gates/`, comments
      included, except as an ordinary word.
- [ ] The diff under `gates/` holds only the names, and the line breaks
      Prettier sets for them.
- [ ] The number of tests is the same before and after.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `13-one-gitleaks-step.md`
- Blocked by `15-electron-finder-on-shared-readers.md`
