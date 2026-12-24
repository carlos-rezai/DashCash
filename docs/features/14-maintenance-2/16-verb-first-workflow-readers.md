---
status: done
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

`readWorkflow` keeps its name. Only names change, in the module, its test, its
callers and `gates/ruleset/ruleset.test.ts`; the `describe` titles that name a
function follow. There is no RED commit.

This ticket approves the change of these names, and nothing else, in the files
under `gates/` that import the module: in `dailyMutation/`, `dailyRun/`,
`electronInstall/`, `pullRequestMutation/`, `pullRequestSandbox/`,
`pullRequestWorkflow/`, `pushWorkflow/`, `secretScan/`,
`test-support/withJobSteps/`, `verifyScripts/` and `workflows/`. It also
approves `gates/ruleset/ruleset.test.ts`, which does not import the module:
there, only its two local functions of the same names, `workflowFiles` and
`jobCommands`, are renamed.

## Acceptance criteria

- [x] None of the old names is left in `scripts/` or `gates/`, comments
      included, except as an ordinary word.
- [x] The diff under `gates/` holds only the names, and the line breaks
      Prettier sets for them.
- [x] The number of tests is the same before and after.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `13-one-gitleaks-step.md`
- Blocked by `15-electron-finder-on-shared-readers.md`

## Notes

- `npm run test`: 126 files, 3393 tests, before and after.
- Name-only proof: copies of the 19 changed files under `scripts/` and
  `gates/`, with the old names put back and Prettier run on them, equal
  e95fbe1.
- `gates/ruleset/ruleset.test.ts` does not import the module. It has its own
  copies of `workflowFiles` and `jobCommands`, renamed here to
  `listWorkflowFiles` and `readJobCommands`.
- The owner confirmed the approval for `gates/ruleset/ruleset.test.ts` in the
  review of PR 33, after the change was made.
- `git diff origin/main...HEAD -- gates/ruleset/ruleset.test.ts` holds renames
  only; no assertion changed.
- The old names still left are the word "triggers" in three test titles.
