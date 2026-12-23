---
status: in-progress
---
# Renovate's npm group in four

## What to build

One failing package holds back every npm update, because all are one group. Four
groups, each a **Renovate PR** of its own:

| `groupName` | Packages |
| --- | --- |
| `storybook` | `storybook`, `@storybook/*`, `eslint-plugin-storybook` |
| `test tools` | `vitest`, `@vitest/*`, `@playwright/test`, `@stryker-mutator/*` |
| `electron` | `electron` |
| `npm dependencies` | every other npm package, `electron-vite` included |

- `renovate.json`: three rules after the npm rule and before the Node rule, since
  later rules win. Each matches the npm manager and its packages by name, keeps
  lockfile maintenance out, and sets `groupName`, the same `commitMessageTopic`,
  and the action, extra and suffix the npm rule sets. The npm rule, the Node rule
  and the three **Hold rules** stay.
- Check in Renovate's documentation how a name pattern is written, and which
  match key takes one, before using it; name the page in the Notes.
- `gates/renovate/renovate.ts` checks the split: each of the three groups exists,
  holds exactly its packages, and stands after the npm rule and before the Node
  rule. Each title passes the commitlint config, as every group's does today.

This ticket approves exactly these gate files: `gates/renovate/renovate.ts` and
`gates/renovate/renovate.test.ts`, and `renovate.json` with them. The checks that
exist stay as strict as they are.

## Acceptance criteria

- [x] A RED commit adds the tests; the one on the committed config fails.
- [x] Tests: a missing group, a package missing from a group, one too many, a
      group before the npm rule and one after the Node rule each fail with a
      message that names the group.
- [x] Every npm package in the workspace's `package.json` files falls into the
      group of the table; a test shows it on the committed files.
- [x] The Notes say what cannot be proved here: Renovate's first run after the
      merge is the real test, and the open **Renovate PRs** will be regrouped.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `11-renovate-gate-shared-parts.md`

## Notes

- Renovate's documentation, read on 2026-12-23:
  - https://docs.renovatebot.com/string-pattern-matching/: a string that is not a
    `/regex/` is a glob, read by minimatch in any case; an exact name is a glob
    too. In its examples `*` does not cross a slash, so `@storybook/*` takes every
    package of that scope and `electron` does not take `electron-vite`.
  - https://docs.renovatebot.com/configuration-options/, `matchPackageNames`: it
    takes an exact name, a glob or a regular expression. `matchDepNames` behaves
    the same on `depName`. The three groups use `matchPackageNames`, with the
    names as the table writes them.
  - The same page, `packageRules`: every matcher of a rule must match, one
    positive pattern of a matcher is enough, and later rules override earlier
    ones.
- What cannot be proved here: Renovate's first run after the merge is the real
  test, and the open **Renovate PRs** will be regrouped.
- The three rules stand right after the npm rule, before the github actions rule;
  the pinned lists of topics and titles say so.
- The existing fixtures and the two pinned lists (group topics, titles) grew by
  the three groups, because the committed config grows by them. "fails the rule
  order" now expects the message of the Node rule instead of any violation: one of
  its orders puts the three groups after the Node rule, which would fail by itself.
- The **Hold rules** match by name too, but set no `groupName`, so `typescript`
  and `@types/node` stay in `npm dependencies`; a test shows it on the committed
  config.
- These cases passed from the start and were proved by a temporary break, undone:
  - the title of each of the three groups on the commitlint config: the gate left
    out the group rules with `matchPackageNames`, and all three failed;
  - `electron-vite`, `@types/node` and `typescript` in `npm dependencies`: a rule
    `electron` with `electron*`, `@types/node` and `typescript` in `renovate.json`,
    and all three failed;
  - "fails the rule order": the check of the rules after the Node rule was off, and
    all three orders failed.
- Renovate's config validator is not installed in `node_modules`, so it was not
  run on `renovate.json`; nothing was installed or downloaded for it.
- The gate finds the npm rule by its `groupName`, `npm dependencies`, and takes
  each split group to be one rule. It does not look for a later rule of another
  group that takes the same packages back; on the committed config the test of
  the workspace's packages shows that none does.
- README.md and the docs that name Renovate's groups stay as they are: the split
  makes no sentence there wrong.
