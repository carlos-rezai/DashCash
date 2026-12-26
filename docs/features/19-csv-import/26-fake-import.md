---
status: open
---
# The fake import

## Parent PRD

`prd.md`

## What to build

One sample preview and one sample file for every **Story** of the wizard, with the
prototype's numbers (plan Phase 25; PRD Testing Decisions; design log Q35, P5). Its
answer to a commit follows in `60-fake-import-commit.md`.

`apps/desktop/src/renderer/test-support/fakeImport/fakeImport.ts` with
`fakeImport.stories.tsx`, titled `Test support/fakeImport`:

- `SAMPLE_PREVIEW: ImportPreview`, a **New bank format**, from store.js's
  `importSample` and the mapping table of `ImportWizard.dc.html`:
  - columns "Buchungstag", "Valutadatum", "Betrag",
    "Beguenstigter/Zahlungspflichtiger", "Verwendungszweck", "Saldo";
  - first row "25.10.2026", "25.10.2026", "-6,80", "Bäckerei Kamps",
    "Kartenzahlung", "1.529,60";
  - mapping: date 0, amount 2, merchant 3, purpose 4, balance 5;
  - 25 rows, none unreadable, 5 **Duplicates**, 20 **New rows**, from 2026-09-15 to
    2026-10-25, total spending −557,83 €;
  - **Balance check** on 2026-10-25: stated 1.529,60 €, calculated 1.531,10 €;
  - this month 382,40 € spending and 500,00 € income, last month 441,20 € and
    500,00 €.
- `KNOWN_BANK_PREVIEW`: the same with the profile name "Sparkasse CSV-CAMT V2".
- `createSampleFile(): File`, 8.602 bytes, so "8,4 KB", named
  "Umsaetze_Sparkasse_Giro_2026-10-25.csv".
- `answerImport(preview?: ImportPreview | null): FakeBridgeHandlers`, the handler of
  `import:preview`, by default with `SAMPLE_PREVIEW`. Each answer is a copy, carries
  the request's mapping when it has one, and is `null` when the **Story** passes
  `null`. A **Story** gives it to `installFakeAccounts` as `handlers`.

**Read**: `importSample` in `docs/design/prototype/lib/store.js` (grep it) and
`mapFields` in `docs/design/prototype/ImportWizard.dc.html` (grep it);
`fakeAccounts.ts` and `fakeBridge.ts` in `apps/desktop/src/renderer/test-support/`;
follow `AnswersAnotherChannelFromTheHandlers` and `HoldsTheSampleAccounts` in
`fakeAccounts.stories.tsx`.

Touches no gate file and nothing under `.claude/`. The issue-loop's agents write
both the code and its tests (`CLAUDE.md`, Tests). **Stop and report**, without a
workaround, when a step seems to need a gate file or a change under `.claude/`,
when a failing test looks wrong, or when **Verify** fails outside this ticket's
files.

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

- [ ] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [ ] **Stories**: `SAMPLE_PREVIEW` equals the values above, written out in the
      **Story**; `KNOWN_BANK_PREVIEW` differs from it only in its profile name; the
      sample file's name and size.
- [ ] **Stories**, the answer: a copy, so that changing it leaves the next one as it
      was; the mapping of the request when it has one, else the sample's; `null` when
      asked for; a given preview instead of the sample.
- [ ] **Story**: through `installFakeAccounts`, with `pending` and `failing` working
      on `import:preview` and the request recorded.
- [ ] The existing **Stories** of `installFakeAccounts` are unchanged and green.
- [ ] Every new assertion was seen failing without its change.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `25-preview-in-main.md`

## User stories addressed

- User stories 76, 77, 78

## Notes

The build lists here what it left out or decided, and why.
