---
status: in-progress
---
# Category colours

## Parent PRD

`prd.md`

## What to build

The 40 **Category colours** in the domain, as numbers (plan Phase 6; PRD
Implementation Decisions "Domain"; design log Q7).

`packages/domain/src/categories/categoryColours/categoryColours.ts`, with
its test:

- `CategoryColour`: the union of the numbers 1 to 40, which indexes
  `theme.color.category` directly.
- `CATEGORY_COLOURS`: the 40 in number order.
- `isCategoryColour(value: unknown): value is CategoryColour`.
- `COLOURS_BY_HUE`: the order the **Colour picker** shows, from store.js
  `CAT_HUES`, in four rows of ten:

```
27 14 35  1 22  9 30 17 38  4
25 12 33 20  7 28 15 36  2 23
10 31 18 39  5 26 13 34 21  8
29 16 37  3 24 11 32 19 40  6
```

No colour value and no hue enters the domain: the values are **Tokens** and
stay in the renderer.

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

- [ ] A RED commit adds the domain tests and fails on them; the RED checks
      pass.
- [ ] Tests: the 40 colours in order; `isCategoryColour` true for 1 and 40,
      false for 0, 41, 1.5, `NaN`, `'1'` and `undefined`; the exact order of
      `COLOURS_BY_HUE` above, each colour once.
- [ ] No colour value and no hue in `packages/domain`.
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `05-category-kinds.md` (the `categories/` folder)

## User stories addressed

- User stories 29 (the domain), 65
