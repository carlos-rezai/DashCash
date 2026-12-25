---
status: in-progress
---
# The deciding rule

## Parent PRD

`prd.md`

## What to build

One function names the **Rule** that decides a transaction, ready for the import
(18) and Uncategorised (20) (plan Phase 31; PRD Implementation Decisions
"Domain"; design log Q10–Q12, A1). Nothing in the app calls it yet.

`packages/domain/src/rules/findMatchingRule/findMatchingRule.ts`, with its test:

```ts
type MatchableRule = { match: RuleMatch; pattern: string; field: RuleField };
export function findMatchingRule<Rule extends MatchableRule>(
  rules: readonly Rule[],
  transaction: { merchant: string; purpose: string },
): Rule | undefined;
```

- **The text a rule reads.** A `merchantAndPurpose` rule reads the merchant and
  the purpose of every transaction, joined by a space and normalised as one text.
  Any other rule applies only when its field is the transaction's
  (`pickRuleField`): a `merchant` rule reads the normalised merchant, a purpose
  rule the normalised purpose.
- **When it matches.** The normalised pattern equals the text (`exact`) or is
  contained in it (`contains`). A pattern with nothing left after normalising
  matches nothing.
- **Which one wins.** An exact rule before a contains rule, then the first in
  list order, so the newest. No match gives `undefined`.

**Read**: `importSample` and `rules:` in `docs/design/prototype/lib/store.js`
(grep both); follow
`packages/domain/src/categories/chooseColour/chooseColour.test.ts`.

Touches no gate file and nothing under `.claude/`; a step that seems to need
one stops and reports it. The issue-loop's agents write both the code and its
tests (`CLAUDE.md`, Tests).

**RED checks.** Before the RED commit, the RED step runs these four on the RED
state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`

The only findings allowed are those caused by a module, export, prop, field or
**Channel** this ticket is still to build: the import or part typecheck cannot
find, the untyped values ESLint reports because of it, and
`not-to-unresolvable`. Every other finding is fixed before the commit, and the
RED report lists the ones left.

## Acceptance criteria

- [ ] A RED commit adds the domain tests and fails on them; the RED checks pass.
- [ ] Tests, the match: equal and contained for each of the four fields; a
      `merchant` rule never matching a PayPal or Klarna transaction, and a purpose
      rule only its own provider's; a pattern in capitals and one with a suffix; a
      pattern of digits matching nothing; an exact `merchantAndPurpose` rule on a
      transaction with an empty purpose.
- [ ] Tests, the choice: an exact rule over a newer contains one; the first of two
      equals; no match; no rules.
- [ ] Each row of store.js's `importSample` gets its `suggestion` from store.js's
      13 rules, the cash withdrawal (`i20`) left out: 18 gives it its keywords.
- [ ] The **Mutation score** stays at or above the **Break threshold**, shown by
      a **Mutation run** narrowed to the module
      (`npm run test:mutation -- --mutate "<file>"`).
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `34-normalised-merchant.md`
- Blocked by `35-rule-field-of-a-transaction.md`

## User stories addressed

- User stories 47, 48, 50, 51, 52, 53, 54, 66, 69, 70
