---
status: done
---
# FileStep

## Parent PRD

`prd.md`

## What to build

The wizard's first step: the two cards beside each other, 1:1 with
`ImportWizard.dc.html` (plan Phase 31; PRD Implementation Decisions "Renderer
components"; design log Q23, P3). It is in no wizard before `51-wizard-frame.md`.

`apps/desktop/src/renderer/features/import/FileStep/` with `FileStep.tsx`,
`FileStep.styles.ts` and `FileStep.stories.tsx`, titled `Features/FileStep`:

```ts
type FileStepProps = {
  accounts: Account[];
  accountId: string;
  file: { name: string; size: number } | null;
  profileName: string | null;
  onAccount: (accountId: string) => void;
  onFile: (file: File) => void;
  onRemove: () => void;
};
```

- A grid of `minmax(0, 5fr) minmax(0, 7fr)`, gap `theme.space.space6`: the
  TargetAccountCard at the left, the FileCard at the right, equally high.
- The step only passes its props on.

**Read**: the grid of `s0` in `docs/design/prototype/ImportWizard.dc.html` (grep
`5fr`); the props of `TargetAccountCard.tsx` and `FileCard.tsx`; `setViewport.ts` in
`apps/desktop/src/renderer/test-support/`. Follow, named parts only since the file is
over 1.000 lines long, `RuleFormModal.stories.tsx`'s `TwoColumns` in
`apps/desktop/src/renderer/features/categories/RuleFormModal/`.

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
- [x] **Stories**, by position: the widths 5 to 7 and the 20,4 px between the cards;
      both equally high with the five sample accounts and with none; the drop zone
      and the slot each filling the right card.
- [x] **Stories**: another account, a chosen file and *Remove* each reaching their
      callback with their value; the accounts, the chosen one, the file and the
      profile's name shown as passed.
- [x] Every prop and every style rule has a **Story** that fails without it; the
      **Accessibility check** passes.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `40-file-card-replace-and-drop.md`

## User stories addressed

- User stories 1, 4, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

Left out of the grid of `s0`, no **Story** failing without them:

- `align-items: stretch`, which is a grid's default.
- The `display: grid; min-width: 0` wrapper around each card: the Card takes the
  full height and shrinks by itself.

Kept without a failing **Story**, as this ticket names it: each `minmax(0, …)`.
The Card's `min-width: 0` already lets both columns shrink; without that too,
plain `fr` columns fail `NarrowColumns` and `LongNames`. A chosen file with a long
unbreakable name in the narrow window does not make a **Story** fail without
`minmax(0, …)` either, tried one column at a time.
