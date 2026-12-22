---
status: in-progress
---
# Colour choice

## Parent PRD

`prd.md`

## What to build

Who owns a **Category colour**, and which one a new **Category** gets, from
store.js `colorOwner` and `freeColor` and `CategoryList.dc.html`'s `create`
and `allUsed` (plan Phase 12; PRD Implementation Decisions "Domain"; design
log Q8).

`packages/domain/src/categories/chooseColour/chooseColour.ts`, with its test:

```ts
type ColouredCategory = {
  id: string; colour: CategoryColour; transactionCount: number;
};
findColourOwner(categories, colour, exceptId?)   // first match, or undefined
areAllColoursTaken(categories, exceptId?): boolean
pickNewColour(categories): CategoryColour
```

- `findColourOwner` returns the category itself, with whatever fields the
  caller's type has (the renderer reads its name).
- `exceptId` leaves the category being edited out.
- `pickNewColour` gives the first **Free colour** by number; with none, the
  colour of the category with the fewest transactions, the first of equals.
- The domain imports nothing from the **Contract**; the lists are read-only.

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
- [ ] `findColourOwner`: the owner; none; `exceptId` leaving the edited one
      out; the first of two that share.
- [ ] `areAllColoursTaken`: 39 taken; 40 taken; 40 with the edited category's
      own colour left out; and that colour shared by another.
- [ ] `pickNewColour`: 1 for an empty list; the lowest gap; all taken; equal
      counts; the list given is left unchanged.
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `06-category-colours.md`

## User stories addressed

- User stories 21, 32, 34, 36, 37 (the domain), 65

## Notes

- store.js's last fallback, colour 1 for an empty list, needs no code of its
  own: with no category, colour 1 is the first **Free colour** (design log
  Q8).
