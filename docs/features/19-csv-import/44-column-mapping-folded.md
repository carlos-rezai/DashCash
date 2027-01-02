---
status: done
---
# ColumnMappingCard, folded

## Parent PRD

`prd.md`

## What to build

For a known bank the mapping is folded away under the profile's name, 1:1 with
`ImportWizard.dc.html` (plan Phase 33; PRD Implementation Decisions "Renderer
components"; design log Q29, P3).

`ColumnMappingCard` in
`apps/desktop/src/renderer/features/import/ColumnMappingCard/` gains three props:

```ts
profileName: string | null;   // null: a New bank format
shown: boolean;               // the mapping of a known bank is shown
onShow: () => void;
```

- With a profile name the title reads "Saved profile · <name>".
- Known and not shown: instead of the table one row in 14 px and the muted colour,
  "The saved profile is used. Mapping is only asked the first time per bank." at the
  left and the ghost sm Button *Show mapping* with `chevronDown` after its label at
  the right, at least `--space-3` between them. The button reports `onShow`.
- Known and shown: the table, no line and no button.
- A **New bank format** has its table open whatever `shown` says. An empty
  `profileName` is absent, as `null`.

The card keeps no state: the caller says whether it is shown.

**Read**: the block of `mappingHidden` in
`docs/design/prototype/ImportWizard.dc.html` (grep it); `ColumnMappingCard.tsx` and
`ColumnMappingCard.stories.tsx`, which this ticket extends and follows.

Touches no gate file and nothing under `.claude/`. The issue-loop's agents write
both the code and its tests (`CLAUDE.md`, Tests). **Stop and report**, without a
workaround, when a step seems to need a gate file, a change under `.claude/` or
styling the prototype lacks, when a failing test looks wrong, or when **Verify**
fails outside this ticket's files.

**RED checks.** Before the RED commit, the RED step runs these five on the RED
state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`
- `npm run test:stories`, the full story suite

The only findings allowed are those caused by a module, export, prop, field or
**Channel** this ticket is still to build: what typecheck cannot find, the
untyped values ESLint reports because of it, `not-to-unresolvable`, and in the
story suite this ticket's own new **Stories** and files that cannot load because
of such an import. Every other finding is fixed before the commit, and the RED
report lists the ones left.

## Acceptance criteria

- [x] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [x] **Stories**: folded, with every text, the button at the right and no table, by
      position; the same in a narrow card, the gap kept.
- [x] **Stories**: *Show mapping* reporting once; shown, the table under the
      profile's name without the line and the button.
- [x] **Stories**: a **New bank format** open with `shown` false; an empty profile
      name the same.
- [x] The earlier **Stories** of the card change only by the new props.
- [x] Every prop and every style rule has a **Story** that fails without it; the
      **Accessibility check** passes.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `43-column-mapping-choice.md`

## User stories addressed

- User stories 36, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

- None left out: each rule of the folded row has a **Story** that fails without
  it.
