---
status: done
---
# TargetAccountCard, the tiles

## Parent PRD

`prd.md`

## What to build

The accounts as tiles the user picks one of, 1:1 with the block "Target account" of
`ImportWizard.dc.html` (plan Phase 28, first half; PRD Implementation Decisions
"Renderer components"; design log Q25, I1). The chosen tile's colours and the hover
follow in `36-target-account-colours.md`. It is in no wizard before
`51-wizard-frame.md`.

`apps/desktop/src/renderer/features/import/TargetAccountCard/` with
`TargetAccountCard.tsx`, `TargetAccountCard.styles.ts` and
`TargetAccountCard.stories.tsx`, titled `Features/TargetAccountCard`:

```ts
type TargetAccountCardProps = {
  accounts: Account[];
  accountId: string;
  onChoose: (accountId: string) => void;
};
```

- A Card, padding `lg`, kicker "Step 1", title "Target account".
- One button per account in list order, in a column with 6 px between them: the round
  mark (16 px, a 1,5 px border and the ground's ring inside), the name, which takes
  the room, and the type's label at the right in 12 px and the faint colour. Padding
  10 px 12 px, 10 px between the parts, a hairline border, text at the left, 14 px.
- `aria-pressed` tells the chosen one; it looks like the others until ticket 36:
  transparent, the divider as border, the mark's border neutral 400.
- Without accounts the card shows its titles alone.

Every value is a **Theme** token: an existing one that fits is reused; a new one
holds exactly the prototype's value and is named after the component. Resting
colours are read inside a `pointer-events: none` container.

**Read**: the block "Target account" in
`docs/design/prototype/ImportWizard.dc.html` (grep `accountTiles`); `Card.tsx` in
`apps/desktop/src/renderer/components/Card/`; `ACCOUNT_TYPE_DETAILS` in
`packages/domain/src/accounts/accountTypes/accountTypes.ts`. Follow, named parts only
since the file is over 1.000 lines long, `AccountList.stories.tsx`'s `TileFocus`,
`theHolder` and `release` in
`apps/desktop/src/renderer/features/accounts/AccountList/`.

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
- [x] **Stories**: the five sample accounts with the second chosen, every text in
      order and `aria-pressed` on that one alone; no account, the titles alone.
- [x] **Stories**: a click, and Enter on the focused tile, each reporting that
      account's id once; the focus ring, driven with `userEvent.tab()`.
- [x] **Stories**, by position: the tiles fill the card's width, 6 px apart; the mark
      16 px at the left, the type at the right, the paddings.
- [x] Every prop and every style rule has a **Story** that fails without it; the
      **Accessibility check** passes.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

None, can start immediately.

## User stories addressed

- User stories 1, 15, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

- Left out: the mark's `background: {{ t.dotFill }}`, transparent on a tile that
  is not chosen, which a `span` already is. Ticket 36 adds the chosen fill.
- Without accounts the empty column stays, as in the prototype, so the card keeps
  its gap below the titles: no test decides this.
- The tiles have `type="button"`, as in the prototype and the other tiles: no
  test decides this.
- The chosen tile takes the same colours as the others until ticket 36: no test
  decides this.
- A name that cannot break and is longer than its tile runs past it, as the
  prototype's rules give it: no test decides this.
