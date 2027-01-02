---
status: done
---
# Import another file

## Parent PRD

`prd.md`

## What to build

The user goes on with the next account's file (plan Phase 54, third part; PRD
Implementation Decisions "Renderer components"; design log Q31, A4, A7, I1).

In `apps/desktop/src/renderer/features/import/ImportWizard/ImportWizard.tsx`, *Import
another file* on the done card starts afresh:

- the File step with the first account chosen, no file and a disabled button, through
  the hook's `startAgain`;
- the mapping of a known bank folded again, also when the user had opened it before;
- no **Duplicate** kept, whatever the last import kept (correction C6 of the design log,
  "Corrections by the human", and E8);
- when the accounts could not be read again after the import, the inline Snackbar
  "Couldn't load your accounts" now shows, as it does for any failed read.

The accounts are not read a further time. The success snackbar keeps its own time.

**Read**: `restart` in `docs/design/prototype/ImportWizard.dc.html` (grep it);
`ImportWizard.tsx` and `ImportWizard.stories.tsx`, which this ticket extends: follow
the done card's **Stories** (tickets 74, 75) and the one of *Show mapping* (ticket
53); design log A4, A7, E8.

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
- [x] **Story**: after an import into the second account, *Import another file* gives
      the File step with the first account, the drop zone, "Step 1 of 3" and a
      disabled button.
- [x] **Story**: the next file, chosen after an opened mapping of a known bank, has
      its mapping folded and was asked for with `null` as its mapping; after an import
      with a **Kept duplicate** it was asked for with none, and every box is unchecked.
- [x] **Story**: a second import right after the first is stored too, with its own
      counts on the card.
- [x] **Story**: after a failed re-read the card shows, and the read error alone once
      the button is pressed.
- [x] The earlier **Stories** of the wizard are unchanged and green.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify:full` is green.

## Blocked by

- Blocked by `75-done-card-navigation.md`

## User stories addressed

- User stories 54, 59, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

None left out: the ticket takes `restart`, which is behaviour only, and adds no
styling.
