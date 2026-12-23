---
status: open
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

- [ ] A RED commit adds the tests; the one on the committed config fails.
- [ ] Tests: a missing group, a package missing from a group, one too many, a
      group before the npm rule and one after the Node rule each fail with a
      message that names the group.
- [ ] Every npm package in the workspace's `package.json` files falls into the
      group of the table; a test shows it on the committed files.
- [ ] The Notes say what cannot be proved here: Renovate's first run after the
      merge is the real test, and the open **Renovate PRs** will be regrouped.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `11-renovate-gate-shared-parts.md`
