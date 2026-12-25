---
status: done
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

- [x] A RED commit adds the domain tests and fails on them; the RED checks pass.
- [x] Tests, the match: equal and contained for each of the four fields; a
      `merchant` rule never matching a PayPal or Klarna transaction, and a purpose
      rule only its own provider's; a pattern in capitals and one with a suffix; a
      pattern of digits matching nothing; an exact `merchantAndPurpose` rule on a
      transaction with an empty purpose.
- [x] Tests, the choice: an exact rule over a newer contains one; the first of two
      equals; no match; no rules.
- [x] Each row of store.js's `importSample` gets its `suggestion` from store.js's
      13 rules, the cash withdrawal (`i20`) left out: 18 gives it its keywords.
- [x] The **Mutation score** stays at or above the **Break threshold**, shown by
      a **Mutation run** narrowed to the module
      (`npm run test:mutation -- --mutate "<file>"`).
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `34-normalised-merchant.md`
- Blocked by `35-rule-field-of-a-transaction.md`

## User stories addressed

- User stories 47, 48, 50, 51, 52, 53, 54, 66, 69, 70

## Notes

Wrong versions, each tried once against the 141 tests and put back:

| Wrong version | Failing tests |
| --- | --- |
| `merchantAndPurpose` skipped on a provider's transaction | 4: "reads merchant and purpose together on every transaction > exact on a PayPal transaction" |
| The two texts normalised apart and joined | 3: "normalises merchant and purpose as one text > exact with an empty purpose" |
| A purpose rule applied to every transaction | 8: "a paypalPurpose rule does not find "möwe versand bestellung" on a Klarna transaction" |
| A `merchant` rule applied to a provider's | 4: "a merchant rule does not find "paypal europe" on a PayPal transaction" |
| The text contained in the pattern | 33: "compares the pattern of a merchant rule with its text > contains: matches the part "nordwind"" |
| The pattern not normalised | 11: "normalises the pattern too > exact: a pattern in capitals" |
| An empty pattern matching for `contains` | 12: "nothing left (contains) > only digits, on a text" |
| An empty pattern matching for `exact` on an empty text | 7: "nothing left (exact) > only digits, on an empty merchant" |
| List order alone | 2: "an exact rule over a contains rule before it" |
| The last of two equals | 8: "the first of two equal exact rules" |
| Contains before exact | 3: "an exact rule over a contains rule before it" |

**Mutation run** on `findMatchingRule.ts`: score 100 (35 of 35 killed), break
threshold 83.
