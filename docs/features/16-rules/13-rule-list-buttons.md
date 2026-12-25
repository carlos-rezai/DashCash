---
status: done
---
# RuleList, the row's buttons and the built-in rule

## Parent PRD

`prd.md`

## What to build

The last column of RuleList and the mark of the **Built-in rule**, 1:1 with
`RuleList.dc.html` (plan Phase 11, the buttons; PRD Implementation Decisions
"Renderer components"; design log Q22, I1).

In `apps/desktop/src/renderer/features/categories/RuleList/`:

- A sixth, unnamed column on the shared `ActionsHeadCell` (72 px) and `Actions`.
  Its head cell is a `td`, as in CategoryList, so it needs no name. Each row has
  two ghost sm icon Buttons: `pencil` titled "Edit rule" and `trash` titled
  "Delete rule".
- On the **Built-in rule** the second Button is disabled and titled "Built-in
  cash rule, cannot be deleted"; *Edit rule* stays enabled.
- On the **Built-in rule** the pattern is followed by the outline Tag
  "Built-in", 6 px after it and centred on it; when the cell is too narrow for
  both, the Tag wraps below.
- The buttons do nothing yet: `29-edit-a-rule-from-the-list.md` and
  `33-delete-a-rule-from-the-list.md` wire them.

Every value is a **Theme** token: an existing one that fits is reused; a new one
holds exactly the prototype's value. A rule that changes nothing visible is left
out and listed in this ticket's Notes.

The RED step updates ticket 12's **Stories** where they pin the five columns or
the text of the built-in row's pattern cell, and changes nothing else in them.

**Read**: `RuleList.tsx`, `RuleList.styles.ts` and `RuleList.stories.tsx` of
ticket 12, which this ticket extends. Follow, named parts only since the file is
over 1.000 lines long, `CategoryList.stories.tsx`'s `Columns` and
`BuiltInCategory`.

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

- [x] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [x] **Stories**: the two buttons of an ordinary row, enabled, with their icons
      and titles; the built-in row's Tag, its disabled button with its title and
      its enabled *Edit rule*; no other row with the Tag.
- [x] Checked by position: the 72 px column, the buttons at the right edge of
      their cell and 2 px apart, the Tag 6 px after the pattern, and the Tag below
      a long pattern in a narrow card.
- [x] Every style rule has a **Story** that fails without it; the **Accessibility
      check** passes.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `12-rule-list-rows.md`

## User stories addressed

- User stories 38, 39, 69, 70

## Notes

One new **Theme** token, `space.ruleListTagGap` (6 px). The column and the row
of buttons are the shared `ActionsHeadCell` and `Actions`.

Each style rule, removed alone, fails these **Stories**:

| Rule | Fails |
| --- | --- |
| pattern row `display: flex` | `BuiltInRule`, `BuiltInRuleInANarrowCard` |
| pattern row `align-items: center` | none |
| pattern row `gap` | `BuiltInRule`, `BuiltInRuleInANarrowCard` |
| pattern row `flex-wrap: wrap` | `BuiltInRuleInANarrowCard` |
| pattern `font-variant-numeric: tabular-nums` | `BuiltInFigures`, `LargeHits` |
| `ActionsHeadCell` (a plain `td` instead) | `TableStyles`, `Columns` |
| `Actions` (a plain `div` instead) | `Columns` |

`align-items: center` moves the pattern's text by only about 0.15 px. It stays
because this ticket names the centring (`CLAUDE.md`, Design).

Left out of the prototype: the `div` around the pattern, and its `span`, on a
row without the Tag. The pattern alone looks the same without them, so only the
**Built-in rule** has them.
