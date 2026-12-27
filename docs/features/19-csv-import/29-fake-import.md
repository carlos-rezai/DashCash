---
status: done
---
# The fake import

## Parent PRD

`prd.md`

## What to build

One sample preview and one sample file for every **Story** of the wizard, with the
prototype's numbers (plan Phase 25; PRD Testing Decisions; design log Q35, P5).
Corrections C3 and C6 (design log, "Corrections by the human", E5 and E7) win over the
PRD and the plan: it has **Pending rows**, and its **Duplicates** are listed. Its
answer to a commit follows in `68-fake-import-commit.md`.

`apps/desktop/src/renderer/test-support/fakeImport/fakeImport.ts` with
`fakeImport.stories.tsx`, titled `Test support/fakeImport`:

- `SAMPLE_PREVIEW: ImportPreview`, a **New bank format**, from store.js's
  `importSample` and the mapping table of `ImportWizard.dc.html`:
  - columns "Buchungstag", "Valutadatum", "Betrag",
    "Beguenstigter/Zahlungspflichtiger", "Verwendungszweck", "Saldo";
  - first row "25.10.2026", "25.10.2026", "-6,80", "Bäckerei Kamps",
    "Kartenzahlung", "1.529,60";
  - mapping: date 0, amount 2, merchant 3, purpose 4, balance 5;
  - 25 rows, none unreadable (`unreadableLines` is `[]`) and none pending, 5 **Duplicates**, all skipped, 20 **New
    rows**, from 2026-09-15 to 2026-10-25, total spending −557,83 €;
  - the five **Duplicates**, invented, the oldest rows of the file:

    | Place | Day | Amount | Merchant | Purpose |
    | --- | --- | --- | --- | --- |
    | 20 | 2026-09-19 | −6,80 | Bäckerei Kamps | Kartenzahlung |
    | 21 | 2026-09-18 | −42,15 | REWE Markt | Kartenzahlung |
    | 22 | 2026-09-17 | 20,00 | Sample Person | Rückzahlung Kino |
    | 23 | 2026-09-16 | −12,99 | Spotify | Abo September |
    | 24 | 2026-09-15 | −35,00 | Tankstelle Nord | Kartenzahlung |

  - **Balance check** on 2026-10-25: stated 1.529,60 €, calculated 1.531,10 €;
  - this month 382,40 € spending and 500,00 € income, last month 441,20 € and
    500,00 €.
- `KNOWN_BANK_PREVIEW`: the same with the profile name "Sparkasse CSV-CAMT V2".
- `PENDING_PREVIEW`: `SAMPLE_PREVIEW` with 2 **Pending rows** and so 27 rows.
- `createSampleFile(): File`, 8.602 bytes, so "8,4 KB", named
  "Umsaetze_Sparkasse_Giro_2026-10-25.csv".
- `answerImport(preview?: ImportPreview | null): FakeBridgeHandlers`, the handler of
  `import:preview`, by default with `SAMPLE_PREVIEW`. Each answer is a copy, carries
  the request's mapping when it has one, and is `null` when the **Story** passes
  `null`. Each **Duplicate** the request keeps raises `newCount` by one, lowers
  `skippedCount` by one and adds its amount to the total spending when that is below 0;
  the months and the **Balance check** stay the sample's. A place that names no
  **Duplicate** rejects, as main does. A **Story** gives it to `installFakeAccounts` as
  `handlers`.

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

- [x] A RED commit adds the **Stories** and fails on them; the RED checks pass.
- [x] **Stories**: `SAMPLE_PREVIEW` equals the values above, written out in the
      **Story**; `KNOWN_BANK_PREVIEW` and `PENDING_PREVIEW` differ from it only as said;
      the sample file's name and size.
- [x] **Stories**, kept **Duplicates**: one with an amount below 0 and one above, each
      with its three figures; a place that names none rejecting.
- [x] **Stories**, the answer: a copy, so that changing it leaves the next one as it
      was; the mapping of the request when it has one, else the sample's; `null` when
      asked for; a given preview instead of the sample.
- [x] **Story**: through `installFakeAccounts`, with `pending` and `failing` working
      on `import:preview` and the request recorded.
- [x] The existing **Stories** of `installFakeAccounts` are unchanged and green.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `28-preview-in-main.md`

## User stories addressed

- User stories 76, 77, 78

## Notes

The build lists here what it left out or decided, and why.

- A kept place that names no **Duplicate** throws "Refused an Import: a kept row is
  no duplicate", main's text. The **Stories** decide that the call rejects, not the
  message.
- A place kept twice rejects with the same text, as main refuses it: its guard
  takes places without repeats (design log E7). `RefusesAPlaceKeptTwice` decides
  that the call rejects.
- With `null` for the preview the answer is `null` whatever the request keeps, as
  main answers a file that is no CSV before it looks for the **Duplicates** the
  places name. A repeated place is the limit: main's guard refuses it before it
  reads the file, and the fake with `null` does not. No **Story** decides this.
- The sample file is 8.602 zero bytes with no type: the fake never reads it. The
  **Story** decides its name and size alone.
- The total spending of the kept rows is summed by `sumSpending` of
  `packages/domain`, so the fake holds no money rule of its own. The **Stories**
  decide the figures.
- `KNOWN_BANK_PREVIEW` and `PENDING_PREVIEW` share their lists with
  `SAMPLE_PREVIEW`; only the answers are copies. No **Story** decides this.
