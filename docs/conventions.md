# Conventions

**(enforced)** = checked in CI.

## Workflow

grill-me → design-log → ubiquitous-language
→ write-a-prd → prd-to-plan → prd-to-issues
   (unattended: a fresh `planner` agent per skill, which logs every
   answer the sources do not settle as an assumption)
→ issue-loop: tdd → build → review per ticket (unattended)
→ feature PR: pr-review by the reviewer agent → human merges
→ refactor-loop: request-refactor-plan → refactor per step (unattended)
→ refactor PR: pr-review by the reviewer agent → human merges

`/feature-pipeline <name>` runs the whole chain and pauses for the two
merges; write `merged` to continue. It also pauses after the planning when
a ticket names a gate file, since that ticket is the approval to change it,
or anything under `.claude/`, which the human builds: read those tickets
and the design log's assumptions, then write `go`.
`/feature-pipeline <name> build` skips that pause. A run also pauses when a
reviewer answers `STORYBOOK UNREACHABLE`: restart Storybook, reconnect it
with `/mcp` and say so, and the review is repeated. Until a CI workflow runs
on pull requests, the pipeline builds the tickets and stops before the
feature PR.

- Every change belongs to a ticket in `docs/features/`.
- TDD stops at RED: show the failing test, wait for a go (issue-loop: the ticket is the go).
- New domain terms go into `docs/ubiquitous-language.md` before they appear in code.
- Skills and agents live in `.claude/` and are committed.

## Test layers

- **Domain** (Vitest): every rule and every calculation.
- **Story** (Storybook, `play`): a component's behaviour and states, with a fake bridge.
- **End-to-end** (Playwright, `e2e/`): one test per main user flow, written RED in the ticket that completes the flow. A main user flow is a goal the user reaches across pages, IPC and the database, such as importing a CSV or creating an account. A behaviour inside one component is never an end-to-end test.
- Aim for a handful of end-to-end tests per feature at most; everything else belongs a layer lower.
- A test that checks the state of the repository and so fails inside Stryker's sandbox (lint, tracked files) is excluded from mutation runs by name, in the Stryker Vitest config; a file joins that list only through a ticket that names it.
- A story that checks resting colours renders the element, and everything that contains it, inside a container with pointer-events: none until those colours are read, and checks that the element does not match :hover first. Chromium on Linux can apply :hover without pointer movement, and hovering a label also hovers the control it labels, so a wrapper outside the container can still hover the element.
- A font check compares the family name without quotes: Chromium quotes only names that contain a space.
- A story checks the visible result, such as an element's position, size or colour, never a computed CSS keyword the browser may rename: compare a label's edge with its cell's, not `justify-content` with `flex-end` (Chromium 159 reports `flow-end`).
- To compare rendered DOM with a reference, use `isEqualNode`, never the HTML string: attribute order is the framework's detail, not the result.
- A story selects an option by passing the option element (`getByRole('option', { name })`), never by name: `selectOptions` compares names with the option's HTML and misses `&`.
- Text containing a formatted amount is looked up with `normalizer: (text) => text`, because amounts carry a no-break space.

## Branches and pull requests

- `main` is protected; changes land only through a green pull request **(enforced)**.
- One branch per feature, named after its folder: `feat/01-csv-import`. Planning docs and all tickets are committed there.
- The refactor of a feature gets its own branch after the feature is merged: `refactor/01-csv-import`.
- CI runs on every push to `feat/*` and `refactor/*` (`verify`) and on every PR into `main` (`verify:full`, end-to-end tests included).
- A PR into `main` needs every ticket in its folder at `status: done`, and a refactor PR every step of `refactor-plan.md` ticked **(enforced)**.
- PRs land as merge commits, never squashed, so every ticket commit stays readable.
- PR description: the feature folder and one line per ticket; a feature PR also lists the design log's assumptions under "Assumptions".

## Commit messages

```
<type>: [<feature>] <ticket no> <description>
test: [csv-import] 02 add duplicate detection, RED
feat: [csv-import] 02 add duplicate detection
fix: [csv-import] 02 address review
docs: [csv-import] add prd
```

- Every commit follows this format, not just the PR title **(enforced)**.
- `<feature>` is the feature folder name without its number (feature names are unique).
- Ticket commits carry the ticket number, and the ticket must exist **(enforced)**. `refactor:` commits carry the step number from `refactor-plan.md` instead. Planning commits and PR titles have none.
- Types: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `ci` (gate configuration).
- Description: lower case, imperative, no full stop, one line. If it doesn't fit, split the ticket.
- No `@` or `#` anywhere in commit messages or PR titles (GitHub turns them into mentions and links) **(enforced)**.

## Folder structure

```
.claude/                   skills, agents (issue-loop subagents)
.github/                   workflows, CODEOWNERS, PR template
.githooks/                 local git hooks
apps/desktop/src/
  main/                    Electron main: db/, ipc/, updater/, test-support/
  preload/                 exposes the contract, nothing else
  renderer/
    App/                   router and providers, no domain logic
    api/                   IPC calls shared by 2+ features
    assets/ styles/ tokens/
    primitives/ components/ features/ layouts/ pages/
    hooks/                 cross-feature hooks, flat
    types/ utils/ test-support/
packages/domain/src/       money/ import/ rules/ projection/ saving/ accounts/ categories/ test-support/
packages/contract/src/     typed IPC channels
e2e/                       Playwright flows, and tests that need a built Storybook
fixtures/                  invented test data only
gates/                     tests proving configuration gates, one folder per gate
quality/                   audit exceptions, flaky quarantine, license allowlist
scripts/
docs/                      concept.md, conventions.md, quality-gates.md, ubiquitous-language.md,
                           feature-checklist.md, design/, features/
```

## Features and tickets

One folder per feature, numbered in build order; its refactor plan lives there too:

```
docs/features/01-csv-import/
  design-log.md
  prd.md
  plan.md
  01-bank-profile-detection.md
  02-duplicate-detection.md
  refactor-plan.md      # after the feature is merged
```

Ticket header:

```markdown
---
status: open   # open | in-progress | done
---
# Duplicate detection
```

## Module filing

- Every module gets a folder named after itself.
- Components: PascalCase folder with `Name.tsx`, `Name.styles.ts`, `Name.test.tsx`, `Name.stories.tsx` (story required for primitives, components and feature components **(enforced)**).
- Everything else: camelCase folder with `name.ts` and `name.test.ts`, e.g. `domain/src/projection/mortgagePlan/`.
- Tests sit next to their module; only end-to-end tests live in `e2e/`. One
  exception: a test that needs a built Storybook also lives in `e2e/`, so
  that `verify:full` runs it.
- Tool configuration stays at the repository root, where the tools look
  for it. No test lives at the root.
- A test that proves a configuration gate lives in `gates/<gate>/`, e.g.
  `gates/formatting/formatting.test.ts`. An executable gate is a script in
  `scripts/<module>/` with its test beside it.
- No `index.ts` per module. Category folders (`primitives/`, `components/`, `utils/`, `tokens/`) have one barrel each, `index.ts`.
- Each feature has one `index.ts`; never import from inside another feature **(enforced)**.
- `test-support/` is never imported by shipping code **(enforced)**.
- An IPC call with one caller stays in its feature's `api/`; it moves to `renderer/api/` when a second feature needs it.
- No catch-all folders (`misc/`, `common/`, `helpers/`).

## Naming

| What | Style | Example |
| --- | --- | --- |
| Components | PascalCase | `HeadroomMeter` |
| Hooks | camelCase, `use` prefix | `useAccounts` |
| Functions, modules | camelCase, verb first | `normaliseMerchant` |
| Types | PascalCase, no `I` prefix | `RecurringItem` |
| Constants | UPPER_SNAKE_CASE | `MAX_COMPARE_COLUMNS` |
| Feature folders | lower-case | `features/import/` |
| IPC channels | `<area>:<action>` | `accounts:list` |
| E2E tests | kebab-case `.spec.ts` | `import-csv.spec.ts` |
| Docs, feature folders, tickets | kebab-case, numbered | `01-csv-import/02-duplicate-detection.md` |

Domain terms use the exact words from `docs/ubiquitous-language.md`.
