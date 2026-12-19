---
status: in-progress
---
# The Cents lint rule

## Parent PRD

`prd.md`

## What to build

ESLint reports money that bypasses **Cents** (plan Phase 1; PRD "The
`Cents` lint rule", Implementation Decisions "The `Cents` lint rule";
design log Q31–Q33).

- `eslint.config.js`: two `no-restricted-syntax` selectors over every
  TypeScript file in `apps/` and `packages/`, tests and stories included,
  as errors:
  - a type assertion to `Cents` (`as Cents`, `<Cents>`) anywhere but
    `packages/domain/src/money/cents/cents.ts`;
  - a `number` type annotation on a parameter, property or variable whose
    name is money: `cents`, a name ending in `Cents`, or one starting with
    `amount`, `anchor`, `balance`, `budget`, `goal`, `payment` or `spent`
    followed by nothing or an upper-case letter.
- The domain's `no-restricted-syntax` block (`packages/domain/**`) lists
  all four selectors: the two new ones beside `Date.now()` and `new
  Date()`, since a later `no-restricted-syntax` replaces an earlier one for
  the same files.
- `apps/desktop/src/renderer/components/YearTable/YearTable.stories.tsx`:
  `cents` and `startBalance` become **Cents**, so the repository lints
  clean the moment the rule lands.
- `gates/lint/lint.test.ts` gains samples linted with the real config.

**Gate files this ticket changes** (`CLAUDE.md`, Ask first):
`eslint.config.js` and `gates/lint/lint.test.ts`. This ticket is the
approval for exactly those two files; any other gate file stops the
builder, who reports it.

Before the RED commit, `node_modules/.bin/prettier --check <files>`,
`node_modules/.bin/eslint <files>` and `npm run typecheck` run clean on
the files written, so RED fails only on the missing rule. The issue-loop's
agents write both the code and its tests (`CLAUDE.md`, Tests).

## Acceptance criteria

- [x] A RED commit adds the gate samples to `gates/lint/lint.test.ts` and
      fails on them.
- [x] Samples linted with the real config: a cast to `Cents` reports; each
      money name with `number` reports; the twins pass (`toCents(…)`,
      `cents: Cents`, `count: number`, `goalKind: string`, the cast inside
      `cents.ts`); a domain sample still reports `Date.now()`.
- [x] `eslint.config.js` carries both selectors as errors over `apps/` and
      `packages/`; the domain block holds all four selectors.
- [x] `YearTable.stories.tsx` declares its money as **Cents**; `npm run
      lint` and `gates/lint/lintTree.test.ts` pass with zero warnings.
- [x] Every new assertion is shown failing without its change before it is
      kept.
- [x] `npm run verify` is green.

## Blocked by

None — can start immediately.

## User stories addressed

- User stories 1, 2, 3, 4, 5, 6, 65, 66, 67
