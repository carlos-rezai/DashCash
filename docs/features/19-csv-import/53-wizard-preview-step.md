---
status: done
---
# ImportWizard, to the Preview step and back

## Parent PRD

`prd.md`

## What to build

The user goes on to the preview and back (plan Phase 38, first half; PRD
Implementation Decisions "Renderer components"; design log Q29, Q31, A4, I1).
Changing the mapping there follows in `54-wizard-choice-on-the-preview-step.md`, keeping
a **Duplicate** in `55-wizard-duplicates.md`.

In `apps/desktop/src/renderer/features/import/ImportWizard/`:

- The next button leads to the PreviewStep with the hook's preview and mapping, and with
  no **Duplicate** kept.
- From the second step on the footer has *Back* (secondary, `arrowLeft`) before the
  step line. *Back*, and a click on the ticked step in the Stepper, lead back.
- The last step's button reads "Import 20 rows", from `newCount` through
  `describeCount`, with the `check` icon after its label. It does nothing until
  `72-wizard-stores-the-import.md`. The **Balance check** never disables it.
- *Show mapping* opens the mapping of a known bank. The wizard holds that, so it
  stays open while the user goes back and forth.
- A column chosen in the mapping does nothing until ticket 54, "Import anyway" nothing
  until ticket 55.

**Read**: the footer and `nextLabels` in `docs/design/prototype/ImportWizard.dc.html`
(grep `canBack`); `ImportWizard.tsx` and `ImportWizard.stories.tsx`, which this ticket
extends and follows; the props of `PreviewStep.tsx`; `describeCount.ts` in
`apps/desktop/src/renderer/utils/describeCount/`.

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
- [x] **Stories**: forward to the sample's figures with "Step 2 of 2", *Back* and
      "Import 20 rows" enabled beside the notice, its icon; no *Back* on the first
      step.
- [x] **Stories**: back by *Back* and by the Stepper, each with the file and the
      account kept and nothing asked again.
- [x] **Stories**: "Import 1 row", "Import 0 rows" and "Import 1.234 rows".
- [x] **Story**: a known bank's mapping opened with *Show mapping* and still open
      after going back and forth.
- [x] Ticket 52's **Stories** are unchanged and green; every style rule has a
      **Story** that fails without it.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `50-preview-step-unreadable-rows.md`
- Blocked by `52-wizard-file-step.md`

## User stories addressed

- User stories 29, 46, 47, 49, 50, 77, 78

## Notes

The build lists here the prototype rules it left out because they change nothing
visible.

None left out: this ticket adds no style rule.

`Forward` looks up the notice's title exactly as written: the default lookup loses
the amount's no-break space on the page and could never match. Its notice check and
its icon check were both seen failing, without the notice and without the `check`
icon.

Changed by `82-no-import-without-a-row.md`: without a **New row** the last step's
button is disabled.
