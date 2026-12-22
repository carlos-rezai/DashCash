---
status: in-progress
---
# Fake categories story helper

## Parent PRD

`prd.md`

## What to build

The shared story helper every categories **Story** installs its data with,
before the first component that needs it (plan Phase 8; PRD Implementation
Decisions "Renderer data"; design log Q31, P2).

`apps/desktop/src/renderer/test-support/fakeCategories/fakeCategories.ts`
with `fakeCategories.stories.tsx` (titled `Test support/fakeCategories`), in
the shape of `fakeAccounts`:

- `installFakeCategories(categories, options?): FakeBridge` installs the
  **Fake bridge** with an in-memory copy of `categories` that answers
  `categories:list` with a copy, in order. `options.pending` and
  `options.failing` are passed on to `installFakeBridge`;
  `options.handlers` answers every other **Channel**.
- `SAMPLE_CATEGORIES`: store.js's 17 as **Categories**, in this order, Cash
  alone with `builtIn: true`:

  | id | name | colour | kind | transactionCount | ruleCount |
  | --- | --- | --- | --- | --- | --- |
  | groceries | Groceries | 1 | variable | 214 | 2 |
  | dining | Dining out | 2 | variable | 61 | 1 |
  | shopping | Shopping | 3 | variable | 88 | 1 |
  | leisure | Leisure | 4 | variable | 47 | 0 |
  | pets | Pets | 5 | variable | 39 | 1 |
  | transport | Transport | 6 | variable | 72 | 2 |
  | hobbies | Hobbies | 7 | variable | 18 | 1 |
  | health | Health | 8 | variable | 26 | 0 |
  | gifts | Gifts | 9 | variable | 14 | 0 |
  | cash | Cash | 10 | variable | 21 | 1 |
  | rent | Rent | 11 | fixed | 34 | 0 |
  | utilities | Utilities | 12 | fixed | 34 | 1 |
  | phone | Phone & internet | 13 | fixed | 34 | 1 |
  | insurance | Insurance | 14 | fixed | 34 | 1 |
  | subscriptions | Subscriptions | 15 | fixed | 61 | 1 |
  | salary | Salary | 16 | income | 34 | 0 |
  | wohngeld | Wohngeld | 17 | income | 22 | 0 |

- `ALL_COLOURS_TAKEN`: 40 invented categories with one **Category colour**
  each: the 17 above and 23 more with the colours 18 to 40, each with more
  than 14 transactions, so Gifts has the fewest.
- The write **Channels** join it in `13-create-in-main.md`,
  `18-update-in-main.md` and `22-merge-in-main.md`.

Touches no gate file and nothing under `.claude/`; a step that seems to
need one stops and reports it. The issue-loop's agents write both the code
and its tests (`CLAUDE.md`, Tests).

**RED checks.** Before the RED commit, the RED step runs these four on the
RED state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`

The only findings allowed are those caused by a module or export this
ticket is still to build, or by a part one is still to gain (a parameter, a
prop, a field, a **Channel**; design log I3): the import or part typecheck
cannot find, the untyped values ESLint reports because of it, and
`not-to-unresolvable`. Every other finding is fixed before the commit, and
the RED report lists the ones left.

## Acceptance criteria

- [ ] A RED commit adds the helper's **Story** and fails on it; the RED
      checks pass.
- [ ] **Stories**: `categories:list` answering the categories in order, as a
      copy (changing the answer leaves the next answer as it was); a pending
      one; a failing one; another **Channel** answered from
      `options.handlers`; the recorded requests.
- [ ] `SAMPLE_CATEGORIES` holds exactly the table above, Cash alone built in.
- [ ] `ALL_COLOURS_TAKEN` holds each **Category colour** exactly once, starts
      with the 17 samples, and Gifts alone has the fewest transactions.
- [ ] No **Shipping code** imports the helper (`npm run lint:deps`).
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `01-fake-bridge-options.md`
- Blocked by `07-categories-list-in-main.md` (`Category`,
  `categories:list`)

## User stories addressed

- User stories 19, 65
