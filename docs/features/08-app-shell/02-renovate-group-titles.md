---
status: in-progress
---
# Renovate group titles in lower case

## Parent PRD

`prd.md`

## What to build

Every **Renovate PR** title passes `check:commits`, whichever topic
Renovate takes for a group (plan Phase 2; PRD "Renovate group titles",
Implementation Decisions "Renovate"; design log Q12–Q14). PR 15 is titled
`chore: [supply-chain] update Node.js`, which `check:commits` rejects
(`subject-case`): Renovate took its own topic for the node dependency, and
the gate, which models a group's topic as its `groupName`, did not see it.
This supersedes 05's "a group rule sets no `commitMessageTopic`" (05 design
log Q13, Q14; 05 ticket 03); that log stays as written.

- `gates/renovate/renovate.test.ts`, RED first:
  - the committed-config test expects each of the three group rules to set
    `commitMessageTopic` to its `groupName`: `npm dependencies`,
    `github actions`, `node`;
  - a sample config whose node group sets `commitMessageTopic: "Node.js"`
    fails `subject-case` through the commitlint config `loadCommitConfig`
    loads (the one `check:commits` uses);
  - a group rule whose `commitMessageTopic` is missing, not a string, or
    differs from its `groupName` fails with
    `a group rule sets commitMessageTopic to its groupName`;
  - the sample configs' group rules gain their topics; the test "a group
    rule sets no `commitMessageTopic`" goes; the lockfile maintenance and
    vulnerability alert tests stay unchanged.

  RED: the committed `renovate.json` has no group topics, and the
  `Node.js` sample is not reported today.
- `renovate.json`: the three group rules gain `commitMessageTopic` equal to
  their `groupName`; nothing else changes. The titles then read
  `chore: [supply-chain] update npm dependencies`, `… update github
  actions` and `… update node`.
- `gates/renovate/renovate.ts`: `findRenovateViolations(config,
  commitConfig, nodeVersion)` keeps its signature. The check "a group rule
  sets no commitMessageTopic" becomes "a group rule sets
  commitMessageTopic to its groupName" (missing, not a string or different
  all fail). Each group's title is assembled from the prefix, action, the
  rule's own `commitMessageTopic`, extra and suffix, and linted through
  `findTitleViolations` with the commit config, as today. Lockfile
  maintenance and vulnerability alerts stay as they are. The module's and
  the test's header comments say so.

This ticket is the approval to change exactly `gates/renovate/renovate.ts`
and `gates/renovate/renovate.test.ts`. `renovate.json` is not a gate file
(02, Q49). The issue-loop's agents write both the code and its tests
(`CLAUDE.md`, Tests).

## Acceptance criteria

- [ ] A RED commit changes the Renovate gate test and fails on it: the
      committed `renovate.json` has no group topics, and the `Node.js`
      sample is not reported.
- [ ] Each of the three group rules in `renovate.json` has
      `commitMessageTopic` equal to its lower-case `groupName`; nothing
      else in `renovate.json` changes.
- [ ] The gate fails a group rule whose topic is missing, not a string or
      differs from its `groupName`, with
      `a group rule sets commitMessageTopic to its groupName`.
- [ ] A group whose topic is `Node.js` fails `subject-case` through the
      `check:commits` commitlint config; the committed config passes.
- [ ] The gate lints every group's commit message, not only the node
      group's, through the commitlint config `check:commits` uses: a test
      gives each of the three groups in turn a text that breaks a commit
      rule, and the gate fails on each.
- [ ] The "no `commitMessageTopic`" test is gone; the lockfile maintenance
      and vulnerability alert tests are unchanged.
- [ ] `findRenovateViolations` keeps its signature, and every new assertion
      is shown failing without its change.
- [ ] The **Mutation score** of the Renovate gate module stays at or above
      the **Break threshold** of 83.
- [ ] `npm run verify` is green.

## Blocked by

None — can start immediately.

## User stories addressed

- User stories 7, 8, 9, 10 (group topics and the gate)
- User story 11 (manual check after the merge, in the Notes)
- User stories 67, 68 (gate files named; same agents write code and tests)

## Notes

- Manual check after the merge: Renovate retitles PR 15 to
  `chore: [supply-chain] update node` (no Renovate validator runs in CI;
  02, A12).
