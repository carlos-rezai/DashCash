# Plan: 19 csv-import

> Source PRD: `prd.md`. Decisions: `design-log.md` (Q1–Q38, A1–A10, P1–P3, P5,
> and the human's reorder of the phases beside them).
> Terms in bold are defined in `docs/ubiquitous-language.md`.

## Architectural decisions

Durable decisions that apply across all phases:

- **Routes**: unchanged. The Import **Page** keeps its **Page id**, title and
  subtitle; ImportPage and ImportWizard take `onNavigate`, nothing else (Q24,
  Q33).
- **IPC channels**: `import:preview` (`{ request: ImportRequest; response:
  ImportPreview | null }`, `null` for content that is no CSV) and `import:commit`
  (`{ request: ImportCommit; response: undefined }`) (Q7). Each joins
  `ChannelMap`, the runtime **Channel** list and `startApp`'s handler map in the
  phase that adds it in main. Main narrows every request with its **Contract**
  guard and throws, writing nothing, when it fails. The file crosses the
  **Bridge** as a `Uint8Array`; no permission and no CSP change is needed.
- **Schema**: `MIGRATIONS` gains version 5, `create the import tables`, exactly
  Q22: `bank_profiles`, `imports`, `transactions` and the index on account and
  day. Values are checked in code, never by SQLite. A **Migration** is never
  edited once committed.
- **Key models**:
  - Domain, `packages/domain/src/import/`: `decodeCsv/`, `parseCsv/`,
    `columnMapping/` (`ColumnMapping`, its guard and `guessMapping`),
    `parseBankDay/`, `parseBankAmount/`, `readImportRows/`, `sumSpending/` (P2),
    `findDuplicates/`, `findStatedBalance/`, `sumMonths/`,
    `computeImportCorrections/`, `describeImportAge/`; in `accounts/`,
    `balanceToday/` with **Transactions** and `computeBalanceOn/`. A day is
    'YYYY-MM-DD', money `Cents` with the bank's sign, **Today** a parameter.
  - **Contract**: `ImportFile`, `ImportRequest`, `ImportCommit`, `MonthTotals`
    and `ImportPreview` exactly as Q7; `Account` gains `lastImport`.
    `ImportPreview` has all its fields from the start, and `import:preview`
    never answers a stand-in for one.
  - Main, `main/db/`: `planImport/` is the one place that works out an
    **Import**; `previewImport/` and `commitImport/` are its only callers. Its
    plan is a type of its own that grows over phases 20 to 23: what a later one
    works out is missing from the type until then.
  - Renderer data: `useImportPreview` holds the choice (account, file, mapping)
    and the last answer; `useAccounts()` gains `reReadAccounts`.
- **Renderer placement**: `renderer/features/import/` with `ImportWizard/`,
  `FileStep/`, `TargetAccountCard/`, `FileCard/`, `PreviewStep/`,
  `BalanceCheckNotice/`, `ColumnMappingCard/`, `SummaryStep/`,
  `ImportDoneCard/`, `useImportPreview/`, `api/` and an `index.ts` that exports
  ImportWizard only. Shared code goes to `hooks/`, `utils/`, `styles/`,
  `tokens/theme/`, `test-support/fakeImport/` and
  `main/db/test-support/importRows/`. The **Layer rules** stay as they are.
- **Who holds what** (P3): ImportWizard alone uses `useImportPreview`,
  `useAccounts` and `useSettleWrite` and keeps the wizard step, the opened
  mapping and the done state. Every component below it takes what it shows and
  its callbacks as props. `useImportPreview` shows and removes the
  `import-error` snackbar.
- **Failed and pending writes**: `import:commit` goes through `useSettleWrite`,
  key `import-commit`, title "Couldn't import the file".
- **Styling**: 1:1 with `ImportWizard.dc.html`; every value a **Theme** token, an
  existing one reused before one is added with exactly the prototype's value;
  copy and German number formatting verbatim, the singulars of the PRD apart. A
  prototype rule that changes nothing visible is left out and listed in the
  ticket's Notes. An attribute no one sees is added only where the
  **Accessibility check** asks for it.
- **Stories**: titled as the existing ones: `Hooks/…`, `Styles/…`, `Test
  support/…`, `Features/…`, `Pages/…`. Those in `styles/` and `hooks/` import
  nothing from the **Layers** above tokens. **Today** is 26 Oct 2026. Hover is
  read from the `:hover` rule, focus driven with `userEvent.tab()`, resting
  colours read inside a `pointer-events: none` container, a Select's option
  chosen by its element.
- **Test layers**: domain and **Contract** in Vitest, the domain mutated (the
  **Break threshold** holds); `main/db/` against in-memory `node:sqlite`;
  `startApp`'s wiring with the fake Electron; utils and `api/` in Vitest;
  **Story tests** for hooks, styles, helpers, components and the page; one
  **End-to-end test**, `e2e/import-csv.spec.ts` (phase 54).
- **Gate files the phases name**: none, and nothing under `.claude/` (Q38).

### What every phase holds to

These are user stories 77 and 78. They belong to every phase and every ticket
repeats them; the phases below do not list them again.

- **One phase, one ticket.** Each phase writes the tests of only one piece: one
  domain module; the **Migration**; one db module with its **Channel**; one
  **Contract** guard with its types; one helper or hook; or one state group of one
  component (P1). The ticket step splits a phase that still looks like more than
  one 100k-token step, and merges none.
- **RED commit.** Every phase starts with a RED commit that adds the tests its
  criteria name and fails on them.
- **RED checks.** Before that commit, `node_modules/.bin/prettier --check
  <files>`, `node_modules/.bin/eslint <files>`, `npm run typecheck`, `npm run
  lint:deps` and the full story suite `npm run test:stories` run on the RED
  state. The only findings allowed are those caused by a module, export, prop,
  field or **Channel** the ticket is still to build. In the story suite only the
  ticket's own new **Stories** may fail, and those that cannot load because of
  such an import; a **Story** the criteria change counts as new. Every other
  finding is fixed first, and the RED report lists the ones left.
- **What to read.** Each phase ends with a **Reads** line: the tests it extends or
  updates, and one to follow. "Named parts only" marks a file of about 1.000 lines
  or more: a step greps for the named parts and never reads it whole.
- **Assertions.** Every new assertion is shown failing without its change before
  it is kept; every prop and every style rule has a **Story** that fails without
  it. The issue-loop's agents write both the code and its tests, and every ticket
  says so.
- **Verify.** `npm run verify` is green at the end of every phase. The phases that
  change what a **User flow** runs through end with `npm run verify:full`: 1, 13,
  15, 39, 40, 41, 51, 54, 56 and 57.
- **Stop and report**: a gate file, a change to `.claude/`, a prototype rule that
  seems to need styling it lacks, a failing test that looks wrong, or a **Verify**
  failure outside the phase's files.

### The order

| Group | Phases | Ends with |
| --- | --- | --- |
| Shared helpers and base styles | 1–5 | autoHide, three text helpers, the StatTile row |
| A. A bank's file on the Preview step, in main | 6–24 | `import:preview` answers the whole **Import preview** |
| A. A bank's file on the Preview step, on screen | 25–39 | the running app reads a file and shows what an **Import** would do |
| B. **Transactions** in an **Account**'s balance | 40–41 | the **Balance today** counts what an **Import** stores |
| C. The Summary step | 42–44 | two months side by side, all three steps |
| D. The **Import** itself | 45–54 | "Import a CSV", end to end |
| E. The **Last import** | 55–57 | the AccountCard says how fresh it is |

`import:preview` joins only once the plan is whole (24), so every value it answers
is a real one: the human's decision. Until 44 the wizard has two steps, and until
53 its last button does nothing. The two shared **Story** helpers that need the
**Contract**'s import types cannot come first: phases 25 and 50.

---

## Shared helpers and base styles

## Phase 1: Snackbars that hide themselves

**User stories**: 53 (the snackbar)

### What to build

`notify` of `useSnackbars` takes an optional `autoHide` in milliseconds, after
which that snackbar, and only that one, is dismissed. One that replaced it under
the same key keeps its own time. Without `autoHide` nothing changes.

### Acceptance criteria

- [ ] **Stories**: shown until its time and gone after it; kept without
      `autoHide`; only itself gone while others stay; a keyed one replaced before
      its time leaves the new one its own full time, and an unlimited one for good;
      one dismissed early changes nothing later.
- [ ] The existing **Stories** of `useSnackbars` and `useSettleWrite` are unchanged.
- [ ] `npm run verify:full` is green.

**Reads**: extends `useSnackbars.stories.tsx`; follow its `SameKeyReplaces` and
`DismissRemoves`.

---

## Phase 2: A day from its ISO text

**User stories**: 25 (the period)

### What to build

`readIsoDay(text)`: 'YYYY-MM-DD' as a day at local midnight, the reverse of
`formatIsoDay`.

### Acceptance criteria

- [ ] Tests: a day in summer time and one in winter time, the first and the last
      day of a year, 29 Feb; each at local midnight and back to its text through
      `formatIsoDay`.

**Reads**: follow `formatIsoDay`'s and `formatDay`'s tests.

---

## Phase 3: Month names

**User stories**: 41 (the copy)

### What to build

`formatMonthName(day)`: the full English month, "September". The short form "Oct"
that phase 42 needs comes from the list `formatDay` already has, never a second
one.

### Acceptance criteria

- [ ] Tests: each of the twelve full names; the short form of a month equal to the
      one `formatDay` shows.
- [ ] `formatDay`'s tests are unchanged and green.

**Reads**: `formatDay.ts`; follow its test.

---

## Phase 4: File sizes

**User stories**: 7 (the size)

### What to build

`formatFileSize(bytes)`: KB of 1.024 bytes with one decimal, German: "8,4 KB".

### Acceptance criteria

- [ ] Tests: 8.602 bytes as "8,4 KB"; 0; a whole number of KB with its ",0"; 1.000
      KB and more with the full stop; a size that rounds up.

**Reads**: follow `formatCount`'s test.

---

## Phase 5: Row of four StatTiles

**User stories**: 25, 41 (the layout)

### What to build

A base style in `styles/`: four equal columns that may shrink, gap `--space-6`.
Steps 2 and 5 of the prototype use it.

### Acceptance criteria

- [ ] **Stories**, by position: four children of equal width sharing the row, the
      gap between them, and still four equal columns in one narrower than a child's
      content.
- [ ] The **Story** imports nothing from the **Layers** above tokens.

**Reads**: follow `table.stories.tsx`'s `ActionsRow`.

---

## Slice A: a bank's file on the Preview step, in main

## Phase 6: Bytes to text

**User stories**: 17

### What to build

`decodeCsv(content)`: UTF-8, else Windows-1252 when the bytes are not valid UTF-8;
without a byte-order mark (Q9).

### Acceptance criteria

- [ ] Tests: "Bäckerei Kamps" in both encodings; "€" in both; a byte-order mark
      dropped; plain ASCII; no bytes at all.
- [ ] The **Mutation score** stays at or above the **Break threshold**, as after
      every domain phase below.

**Reads**: follow `parseEuros.test.ts`.

---

## Phase 7: Text to rows

**User stories**: 12, 18, 19, 20, 24 (blank lines)

### What to build

`parseCsv(text)`: the **Header row** and the rows below it, or nothing when the
text is no CSV (Q10, A2). Quoted cells, doubled quotes, line breaks in quotes, LF
and CRLF. The delimiter is the first of semicolon, tab and comma that gives some
row three filled cells; the **Header row** is the first of the rows with the most
filled cells. A row without a filled cell is dropped. No such row, or none below
it: no CSV.

### Acceptance criteria

- [ ] Tests: each delimiter, and the first that fits when two would; a quoted
      delimiter, a doubled quote and a line break in quotes; LF and CRLF, with and
      without a last line break; lines above the header skipped; a trailing
      delimiter; blank lines and rows of empty cells dropped.
- [ ] Nothing for: an empty text, a prose text, rows of two filled cells, a header
      alone.

**Reads**: follow `normaliseMerchant.test.ts`.

---

## Phase 8: Column mapping

**User stories**: 32, 34 (the model)

### What to build

`columnMapping/`: `ColumnMapping`, the five fields date, amount, merchant, purpose
and balance, each the place of a column or none; its guard, which the **Contract**
and the **Bank profiles** in main share; and `guessMapping(columns)`, which looks
for the names of Q12 in any case and in that order, none otherwise.

### Acceptance criteria

- [ ] `guessMapping`: the columns of store.js's four profiles; another case; the
      earlier of two names that both occur; the first of two equal columns; an
      unknown header with five times none.
- [ ] The guard: a valid mapping and one of five nulls pass; a missing field, a
      negative number, a fraction, a text and a non-object each fail.

**Reads**: `store.js`'s `profiles`; follow `ruleFields.test.ts`.

---

## Phase 9: A bank's day

**User stories**: 21

### What to build

`parseBankDay(text)`: "25.10.2026", "25.10.26" (20xx) and "2026-10-25" as
'YYYY-MM-DD', real calendar days only, else nothing (Q13).

### Acceptance criteria

- [ ] Tests: each form; 29 Feb in a leap year and in another; day 31 of a short
      month; month 13 and 0; day 0; an empty text, a word, a day with more text
      around it.

**Reads**: follow `parseEuros.test.ts`.

---

## Phase 10: A bank's amount

**User stories**: 22, 23

### What to build

`parseBankAmount(text)`: **Cents** through `parseEuros`, also with a leading plus,
"€" or "EUR". Full stops only between groups of three digits and at most two
decimals; anything else cannot be read (Q13, A1).

### Acceptance criteria

- [ ] Tests: "-1.234,56", "+20,00", "6,80 EUR", "6,80 €", "-6,80", a whole number
      and one decimal; millions with two full stops.
- [ ] Nothing for "6.80", "1,234.56", "1,234", "1.23,00", three decimals, a
      trailing sign, an empty text and a word.

**Reads**: `parseEuros.ts`; follow `parseEuros.test.ts`.

---

## Phase 11: The rows of an import

**User stories**: 24, 34, 37 (the count)

### What to build

`readImportRows(rows, mapping)`: the readable rows (day, **Cents**, **Merchant**,
**Purpose** and the text of the balance cell) in file order, and the number of
**Unreadable rows** (Q14).

### Acceptance criteria

- [ ] Tests: a readable row with every field; only the day, and only the amount,
      readable: unreadable; neither: left out; a short row reading missing cells as
      empty; an empty merchant accepted.
- [ ] Purpose or balance without a column reads as empty; date, amount or merchant
      without one makes every row unreadable, and so does a file where no row reads.

**Reads**: `parseBankDay.ts`, `parseBankAmount.ts`; follow
`findMatchingRule.test.ts`'s first cases.

---

## Phase 12: Total spending

**User stories**: 27 (the figure)

### What to build

`sumSpending(rows)`: the sum of the amounts below 0, itself at most 0 (Q16, P2).

### Acceptance criteria

- [ ] Tests: both signs mixed, only income, only spending, no rows; the rows listed
      in store.js's `importSample` give the prototype's `spendTotal`.

**Reads**: `ImportWizard.dc.html`'s `spendTotal`; follow `balanceToday.test.ts`.

---

## Phase 13: The import tables

**User stories**: 70 (the tables), 71, 72

### What to build

**Migration** 5 creates the three empty tables and the index of Q22, so a new
**Database** and an existing one both hold them and keep everything else. No
**Bank profile** is stored. Deleting an **Account** deletes its **Imports** and
**Transactions**; a deleted import leaves its **Transactions**. The db tests get
their row helper `main/db/test-support/importRows/`: literal invented rows,
functions that store them, and one that reads every row as stored.

### Acceptance criteria

- [ ] Tests: the list of versions and names; a new **Database** at version 5 with
      the tables, their columns, foreign keys and the index, all empty; a version-4
      **Database** keeping its accounts, corrections, categories, rules and
      settings; the older versions reaching 5.
- [ ] Two profiles with one **Header row**, and a row on an unknown account, fail; a
      deleted import leaves its **Transactions** without an import.
- [ ] `deleteAccount` removes the account's imports and **Transactions** and leaves
      another account's.
- [ ] `npm run verify:full` is green.

**Reads**: extends `migrations.test.ts`, whose version-4 expectations become
version 5, and `deleteAccount.test.ts`'s first test; the row helper follows
`ruleRows.ts`.

---

## Phase 14: Duplicates

**User stories**: 60, 61, 62, 63

### What to build

`findDuplicates` splits the readable rows into **Duplicates** and **New rows**
against the account's stored **Transactions**: equal are the day, **Cents**,
**Normalised merchant** and the **Purpose** with its spaces collapsed; each stored
one matches one row (Q15).

### Acceptance criteria

- [ ] Tests: equal in all four; each of the four differing alone; none stored and
      two equal in the file, both new; one stored and two in the file; two stored and
      one in the file; a merchant with another legal suffix; a digit in the purpose;
      extra spaces; the file's order kept in both parts.

**Reads**: `readImportRows`' row type; `normaliseMerchant.ts`; follow
`findMatchingRule.test.ts`'s first cases.

---

## Phase 15: Balance today with transactions

**User stories**: 65, 66, 68

### What to build

`computeBalanceToday` gains the **Account type**, the **Anchor day** and the
**Transactions**: **Anchor** plus **Balance corrections** plus the **Transactions**
after the **Anchor day**, which a mortgage subtracts (Q19–Q21). `listAccounts`
passes none until phase 40; none can be stored before phase 47, so the app shows
what it did.

### Acceptance criteria

- [ ] Tests: **Transactions** before, on and after the **Anchor day**; with
      corrections; each type adding them, a mortgage subtracting them but not its
      corrections; without any, today's results.
- [ ] `listAccounts`' tests are unchanged and green; `npm run verify:full` is green.

**Reads**: extends `balanceToday.test.ts`; `listAccounts.ts`.

---

## Phase 16: The balance on a day

**User stories**: 28 (the figure)

### What to build

`computeBalanceOn(day, …)`, by the two formulas of Q19: on or after the **Anchor
day** forwards, before it backwards; a mortgage subtracts its **Transactions**.

### Acceptance criteria

- [ ] Tests: the day before, on and after the **Anchor day**; **Transactions** on
      the day, just after it and on the **Anchor day** itself; corrections up to the
      day and later; both directions for a mortgage; on **Today** the same as
      `computeBalanceToday`.

**Reads**: phase 15's module; follow `balanceToday.test.ts`.

---

## Phase 17: The stated balance

**User stories**: 28 (the figure), 30

### What to build

`findStatedBalance`: the balance cell of the newest row, for that row's day. The
newest is the first row when its day is the last row's or later, else the last.
None without a balance column or with a cell that cannot be read (Q18).

### Acceptance criteria

- [ ] Tests: newest first; newest last; one day only; one row; an empty and an
      unreadable cell in the newest row, never another row's; no rows; a negative
      balance.

**Reads**: `readImportRows`' row type; follow phase 14's tests.

---

## Phase 18: Two months

**User stories**: 41 (the figures)

### What to build

`sumMonths`: spending and income, both as positive sums, of **Today**'s month and
the one before, by the bank's signs (Q17).

### Acceptance criteria

- [ ] Tests: both months; January with December; the first and last day of each;
      days outside them left out; an empty month; only one sign.

**Reads**: follow phase 12's tests.

---

## Phase 19: The preview's Contract

**User stories**: 75 (the types), 76 (the types)

### What to build

The **Contract** gains `ImportFile`, `ImportRequest`, `MonthTotals`,
`ImportPreview` and the guard of the request (Q7): a string `accountId`, a file
with a name that is not empty and bytes, a mapping that is `null` or passes the
domain's guard, and **Today** as a calendar day. The **Channel** joins in phase 24.

### Acceptance criteria

- [ ] Guard tests: a valid request passes with a mapping and with `null`; each
      failure named above, a missing key and a non-object fail; bytes as an array of
      numbers fail.
- [ ] The package exports the types and the guard.

**Reads**: extends `channels.test.ts` (named parts only: `isRuleDraft` and its
export test, the ones to follow).

---

## Phase 20: The import plan

**User stories**: 8, 25, 36 (detection), 75

### What to build

`main/db/planImport/` takes a checked request, reads the account and the matching
**Bank profile**, and returns the plan the preview and the commit both use, or
nothing when the content is no CSV. A profile matches when its **Header row**
equals the file's. Without a mapping in the request it takes the profile's, or a
guess for a **New bank format**. The plan holds the readable rows without saying
which are new; phases 21, 22 and 23 each add their fields to its type.

### Acceptance criteria

- [ ] Tests: a new bank with the guess; a known one with its name and mapping; a
      mapping in the request winning over both; a header in another order as a new
      format; columns and first row as the file has them.
- [ ] The number of rows with the unreadable ones; the period from the earliest to
      the latest day, whichever way the file runs, none without a readable row.
- [ ] Content that is no CSV gives nothing; an unknown account and a malformed
      stored mapping or **Header row** throw; nothing is written in any case.

**Reads**: follow `listRules.test.ts`; `importRows` of phase 13.

---

## Phase 21: Duplicates in the plan

**User stories**: 26, 27, 58 (the count), 64

### What to build

`planImport` reads the account's **Transactions** and uses `findDuplicates` and
`sumSpending`, so the plan gains the **New rows**, the number of **Duplicates** and
the total spending of the new ones alone.

### Acceptance criteria

- [ ] Tests: an overlapping file; a file of only **Duplicates**; the same rows in
      another account all new; the total spending without the **Duplicates**; the
      number of rows and the period over all of them; a malformed stored
      **Transaction** throwing.

**Reads**: extends and follows phase 20's tests; `importRows`.

---

## Phase 22: The balance check in the plan

**User stories**: 28, 30

### What to build

`planImport` compares the **Stated balance** with `computeBalanceOn` for its day,
the **New rows** included, and the plan carries both. A mortgage's stated balance
is compared without its sign (Q21).

### Acceptance criteria

- [ ] Tests: a file that agrees and one that differs, both numbers and the day; the
      **New rows** counted, the **Duplicates** not twice; corrections; a mortgage
      stated as a negative; no balance column giving none.

**Reads**: extends and follows phase 21's tests.

---

## Phase 23: The months in the plan

**User stories**: 41

### What to build

`planImport` sums the account's stored **Transactions** and the **New rows**
together, for the **Today** of the request. The plan now has every value of an
`ImportPreview`.

### Acceptance criteria

- [ ] Tests: stored rows and new ones in both months; **Duplicates** counted once;
      another account's left out; an account without any.

**Reads**: extends and follows phase 22's tests.

---

## Phase 24: Preview in main

**User stories**: 75

### What to build

`previewImport` narrows the request, plans it and answers an `ImportPreview`, or
`null`; it writes nothing. The **Contract** gains `import:preview`; `startApp`
registers the handler.

### Acceptance criteria

- [ ] The **Channel** list holds `import:preview`.
- [ ] `previewImport`: the whole answer for an invented file, field by field; `null`
      for no CSV; a refused request and an unknown account throw; the **Database**
      unchanged after each.
- [ ] `startApp` answers `import:preview` from the **Database** it opened, and a
      refused one rejects.

**Reads**: extends the **Channel** list test in `channels.test.ts` and the
one-handler-per-Channel and `rules:list` tests in `startApp.test.ts` (both named
parts only); follow `listRules.test.ts`.

---

## Slice A: a bank's file on the Preview step, on screen

## Phase 25: The fake import

**User stories**: 76

### What to build

`test-support/fakeImport/` holds store.js's `importSample` as an `ImportPreview`
(25 rows, 5 **Duplicates**, a **New bank format** and a known one), an invented
sample file of 8,4 KB under its name, and the answer of `import:preview`, which
`installFakeAccounts` takes through its `handlers`.

### Acceptance criteria

- [ ] **Stories**: the sample's figures equal store.js's, one by one; the known
      variant differs only in its profile's name; the answer is a copy and carries
      the mapping of the request when it has one; `null` when a **Story** asks for
      no CSV; `pending` and `failing` work on the **Channel**.
- [ ] The existing **Stories** of `installFakeAccounts` are unchanged and green.

**Reads**: `fakeAccounts.ts`; follow `fakeAccounts.stories.tsx`'s
`AnswersAnotherChannelFromTheHandlers` and `HoldsTheSampleAccounts`.

---

## Phase 26: A file becomes a preview

**User stories**: 11, 12, 13 (a refused file), 14

### What to build

`features/import/` exists with `api/previewImport/` and `useImportPreview`. Given
an account and a file, the hook reads the file's bytes and asks for a preview with
no mapping and **Today**; it holds the file once the answer has arrived. A name
that does not end in ".csv", in any case, and an answer `null` show the
prototype's error, title and message; any other failure, also of reading the
bytes, its title alone. Key `import-error`; a file read well removes it (Q26, Q27,
A5).

### Acceptance criteria

- [ ] `previewImport` in `api/` sends one request and returns the **Bridge**'s
      promise.
- [ ] **Stories**: nothing before the first file; the exact request, bytes
      included, and the file with its answer; no file while the answer is pending;
      ".CSV" accepted; ".pdf" refused without a request; `null`, a rejection and
      unreadable bytes each with their error and no file; a bad file keeping the
      good one; the error gone after a good file, other snackbars kept.

**Reads**: `useToday.ts`, `useSnackbars.tsx`; follow `useStoredList.stories.tsx`,
`Notifications.tsx` and `createAccount.test.ts` in the accounts' `api/`.

---

## Phase 27: Changes of the choice

**User stories**: 9 (the data), 13, 35 (the data), 49

### What to build

The hook asks again on every change of the account, the file or the mapping once
there is a file, and says whether the answer belongs to the current choice. Only
the newest request counts. A failed preview leaves the last answered choice in
force (A3). A new file starts with no mapping; a change of the account keeps the
chosen one (A4). Removing the file, and starting again, drop a request still on its
way.

### Acceptance criteria

- [ ] **Stories**: a new account without a file asks nothing; with one, a request
      with the file and the chosen mapping; a new mapping; a new file without the old
      mapping; not current while pending, current after.
- [ ] Two quick changes answered in the wrong order show the newer; a failed change
      of the account, the mapping and the file each going back, with its error;
      remove and start again while pending showing no late answer and no late error;
      start again also dropping the mapping.

**Reads**: extends phase 26's **Stories**; `holdAnswer.ts`.

---

## Phase 28: TargetAccountCard

**User stories**: 1, 3, 15 (the card)

### What to build

The card "Step 1", "Target account": one tile per account in list order with its
round mark, name and type label, `aria-pressed`, a hover ground, and the accent
ground, border and mark when chosen (Q25).

### Acceptance criteria

- [ ] **Stories**: the five samples with the second chosen, every text in order;
      another chosen; no account, the card with its titles alone; a click and the
      keyboard reporting the id; the chosen tile's and another's ground, border and
      mark; hover on both; the focus ring.
- [ ] The tiles fill the card's width, 6 px apart, the type at the right, by
      position.

**Reads**: `ImportWizard.dc.html`, the block "Target account"; follow
`AccountList.stories.tsx`'s `TileHover` and `TileFocus` (named parts only).

---

## Phase 29: FileCard, the drop zone

**User stories**: 4, 5, 6

### What to build

The card "Step 1", "CSV file" without a file: the dashed drop zone, a button that
fills the card and is at least 190 px high. A click opens the hidden input for
".csv" files; a drop takes the first file; a drop without one does nothing; the
accent tint and border show while a file is over it (Q26, A5).

### Acceptance criteria

- [ ] **Stories**: every text and the icon; choosing a file by click and by
      keyboard; a dropped one; the first of two; a drop without a file; the same file
      chosen twice reported twice; the tint while over it, gone after leaving and
      after the drop.
- [ ] The least height, and filling a taller card, are checked by size; hover and
      focus as the prototype has them.

**Reads**: `ImportWizard.dc.html`, the block "CSV file"; follow phase 28's
**Stories**.

---

## Phase 30: FileCard, the chosen file

**User stories**: 7, 8, 9

### What to build

With a file the same place shows the slot: the `file` icon, the name, "8,4 KB ·
header row read", the Tag "<name> detected" (accent, `check`) or "New bank format"
(warning, `info`), *Replace file* and *Remove*. The slot takes a drop and the tint
too.

### Acceptance criteria

- [ ] **Stories**: a known and a new format with every text, tag tone and icon;
      *Replace file* choosing another; *Remove* reporting once; a drop onto the slot;
      the tint while over it; a long name wrapping inside the card.
- [ ] The slot has the drop zone's size and place, so nothing jumps.

**Reads**: extends and follows phase 29's **Stories**; `Tag.tsx`.

---

## Phase 31: FileStep

**User stories**: 1, 4 (side by side)

### What to build

The two cards beside each other, 5 to 7, gap `--space-6`, equally high.

### Acceptance criteria

- [ ] **Stories**, by position: the two widths and the gap; equal heights with five
      accounts and with none, the drop zone and the slot filling theirs; both cards'
      callbacks passed on.

**Reads**: follow `RuleFormModal.stories.tsx`'s `TwoColumns` (named parts only).

---

## Phase 32: ColumnMappingCard, the table

**User stories**: 31, 33, 34, 35 (the choice)

### What to build

The card "Column mapping", "Map the columns once for this bank", with the table on
the base styles: "DashCash field" (the prototype's five labels), "CSV column" (280
px, sm Selects named by their field, every named column and "(none)") and "First
row" (muted, the cell as the file has it, empty for "(none)") (Q29).

### Acceptance criteria

- [ ] **Stories**: the sample's five rows, every text; the options in file order
      with "(none)" last; a nameless column not offered; two columns of one name told
      apart by their place; each field's choice, and "(none)", reporting the whole new
      mapping; a first row shorter than the header.
- [ ] The column's width, the muted figures and the Selects' accessible names are
      checked.

**Reads**: `styles/table/table.ts`; follow `RuleList.stories.tsx`'s `TableStyles`
and `Columns` (named parts only).

---

## Phase 33: ColumnMappingCard, folded

**User stories**: 36

### What to build

For a known bank the card reads "Saved profile · <name>" with the prototype's line
and the ghost sm button *Show mapping*, without the table until it is shown. The
card takes whether it is shown and reports *Show mapping* (P3).

### Acceptance criteria

- [ ] **Stories**: folded with every text and the button at the right; *Show
      mapping* reporting once; shown, the table under the profile's name and no
      button; a **New bank format** open at once.

**Reads**: extends and follows phase 32's **Stories**.

---

## Phase 34: BalanceCheckNotice

**User stories**: 28 (the notice), 30

### What to build

The notice of the prototype: warning border, tint and `alert` icon, "Balance
check: difference of −1,50 €" (stated less calculated) and its sentence with both
balances and the day. Nothing when the two agree or there is no check (Q19).

### Acceptance criteria

- [ ] **Stories**: the sample, every text; a positive difference; equal balances
      and no check rendering nothing; the border, the ground and the icon's colour and
      place.

**Reads**: `readIsoDay.ts`, `formatDay.ts`, `formatCents.ts`; follow
`Snackbar.stories.tsx`'s tone **Stories**.

---

## Phase 35: PreviewStep

**User stories**: 25, 26, 27

### What to build

The four StatTiles in their row, "Rows in file" with the period, "New rows",
"Duplicates skipped" and "Total spending", then the notice, then the mapping card,
gap `--space-6`.

### Acceptance criteria

- [ ] **Stories**: the sample, every text and the spending in red; counts of 1.234
      through `formatCount`; no period; no spending; the notice between the tiles and
      the mapping, and none without a check; the mapping's callbacks passed on; the
      gaps by position.

**Reads**: `StatTile.tsx`; the row of phase 5; follow phase 31's **Stories**.

---

## Phase 36: PreviewStep, unreadable rows

**User stories**: 37

### What to build

With an **Unreadable row** the inline error Snackbar "Couldn't read 3 of 25 rows"
with "Check the column mapping." stands above the mapping card, which is open for a
known bank too (Q29).

### Acceptance criteria

- [ ] **Stories**: 3 of 25 with a known bank, the mapping open; every row
      unreadable; 1 of 1.234; none, no Snackbar and a folded mapping; the notice
      above the Snackbar when both show.

**Reads**: extends phase 35's **Stories**; follow `RuleList.stories.tsx`'s
`RulesFailed` (named parts only).

---

## Phase 37: ImportWizard, the File step

**User stories**: 2, 10, 15, 16, 46, 48, 74

### What to build

ImportWizard: the Stepper, the FileStep and the footer, one below the other, gap
`--space-6`. The names "File" and "Preview" are one list that also gives "Step 1 of
2" and the next button's label. The footer has a hairline above it, the faint step
line and the primary button "Preview" with `arrowRight`, which does nothing yet and
is disabled without a file. The first account is chosen at first. Nothing shows
while the accounts load, and only the inline error Snackbar "Couldn't load your
accounts" when their read failed (Q25). The accounts feature exports `useAccounts`.

### Acceptance criteria

- [ ] **Stories**: loading; failed; no account, the button disabled; the first
      account chosen, another chosen; a file chosen, the button enabled; *Remove*
      disabling it again; a refused file with its error; the stepper's and footer's
      texts; the hairline and gaps by position.

**Reads**: `Stepper.tsx`, `useImportPreview`; follow `AccountList.stories.tsx`'s
`Loading` and `FailedRead` (named parts only).

---

## Phase 38: ImportWizard, the Preview step

**User stories**: 29, 35, 38, 46, 47, 49, 50 (the label)

### What to build

The next button leads to the PreviewStep; *Back* (secondary, `arrowLeft`) and a
click on the ticked step lead back. The last step's button reads "Import 20 rows"
with `check` and does nothing yet. The button is also disabled while the answer for
the current choice is missing and with an **Unreadable row**, never by the
**Balance check**. The opened mapping is the wizard's, so it stays open (A4).

### Acceptance criteria

- [ ] **Stories**: forward and back, by *Back* and by the Stepper, with file,
      account and mapping kept; no *Back* on the first step; a column chosen changing
      the figures; the button disabled while pending and with an unreadable row,
      enabled beside the notice; "Import 1 row" and "Import 0 rows".
- [ ] *Show mapping* still open after going back and forth, and an opened one after
      the unreadable rows are gone; the title-only error of a failed change.

**Reads**: extends and follows phase 37's **Stories**; `Button.tsx`.

---

## Phase 39: The wizard on the Import page

**User stories**: 1, 4, 25 (in the running app)

### What to build

The thinnest path from a bank's file to the screen: ImportPage takes `onNavigate`
and shows the wizard under its title and subtitle; the App passes its navigation.
The wizard's state ends when the user leaves the page (Q33).

### Acceptance criteria

- [ ] ImportPage **Stories**: the title, the subtitle and the wizard, whose
      `onNavigate` is the page's; its "takes no props" check goes.
- [ ] App **Stories**: `NavigateToImport` shows the wizard with the sample accounts
      and still one `accounts:list`; a file chosen is gone after leaving the page and
      coming back. Every other App **Story** is unchanged.
- [ ] `npm run verify:full` is green.

**Reads**: extends `ImportPage.stories.tsx`; `App.stories.tsx`'s
`answerSamplesAnd`, `navigateTo` and `AccountsPageShowsCards` (named parts only).

---

## Slice B: transactions in an account's balance

## Phase 40: The account list counts transactions

**User stories**: 65, 66, 68

### What to build

`listAccounts` reads each account's **Transactions** and passes them on.

### Acceptance criteria

- [ ] Tests: rows on both sides of the **Anchor day**; only the account's own; a
      mortgage's payment lowering its **Restschuld**; a malformed stored
      **Transaction** throwing; every other value and the order unchanged.
- [ ] `npm run verify:full` is green.

**Reads**: extends and follows `listAccounts.test.ts`; `importRows`.

---

## Phase 41: An account edit with transactions

**User stories**: 67 (the balance entered), 68

### What to build

`updateAccount` stores the new type before it computes its **Balance correction**,
so the balance entered holds when the type changes to or from a mortgage (Q21).

### Acceptance criteria

- [ ] Tests: an account with **Transactions** edited to a mortgage, and one edited
      from it, each reading the balance entered; an edit with the type kept; no
      correction when the balance is unchanged under the same type; a refused update
      leaving type and corrections as they were.
- [ ] `npm run verify:full` is green.

**Reads**: extends and follows `updateAccount.test.ts`; `importRows`.

---

## Slice C: the Summary step

## Phase 42: SummaryStep, the figures

**User stories**: 41, 42, 43

### What to build

The four StatTiles "Spending · Oct to date", "Income · Oct to date", "Rules to
save" and "Left uncategorised", with the prototype's hints (Q30). Every **New row**
is uncategorised and no rule is saved, the true counts until 20.

### Acceptance criteria

- [ ] **Stories**: the sample, every text, spending in red; "… less", equal, and
      "… more" when this month is above the last; January naming December; 20 rows
      with the warning tone and none without it.

**Reads**: `formatMonthName`, the row of phase 5; follow phase 35's **Stories**.

---

## Phase 43: SummaryStep, the two cards

**User stories**: 44, 45

### What to build

Below the tiles, 7 to 5 and aligned at the top: "Rules that will be saved" with its
line for no new rule, and "Recurring and transfers" with "0 payees …", "0 transfers
…" and "Target: Sparkasse Giro".

### Acceptance criteria

- [ ] **Stories**: every text in order, verbatim; another account's name; the two
      widths, the gap and the equal top by position; the muted text.

**Reads**: extends phase 42's **Stories**; follow phase 31's.

---

## Phase 44: ImportWizard, the Summary step

**User stories**: 46, 47, 48, 50

### What to build

"Summary" joins the one list, so the Stepper, "Step 2 of 3" and the next labels
follow, and "Import 20 rows" moves to the last step.

### Acceptance criteria

- [ ] **Stories**: from File over Preview to Summary with each button's label and
      each step line; back by *Back* and by both ticked steps; "Import 1 row" on the
      last step; the target account of the current choice.
- [ ] Phase 37's and 38's **Stories** change only in the number of steps and in the
      step the import button is on.

**Reads**: extends `ImportWizard.stories.tsx`; its forward-and-back **Story** is
the one to follow.

---

## Slice D: the import itself

## Phase 45: Corrections of an import

**User stories**: 67

### What to build

`computeImportCorrections`: for **New rows** after the **Anchor day** and not after
a **Balance correction**, one correction per day of the first correction not before
them, of the opposite of what these rows do to the balance, so for a mortgage with
the rows' own sign. None when that is 0 (Q20).

### Acceptance criteria

- [ ] Tests: the example of Q20; two corrections with rows before each; rows on a
      correction's own day, up to the **Anchor day** and after the last correction; two
      corrections on one day; a sum of 0; a mortgage; no corrections.
- [ ] For each, `computeBalanceToday` with the rows and the new corrections still
      gives the balance entered plus the rows after the last correction.

**Reads**: phase 15's module; follow `balanceToday.test.ts`.

---

## Phase 46: The commit's Contract

**User stories**: 51 (the request)

### What to build

The **Contract** gains `ImportCommit` and its guard: an import request whose
mapping is never `null`. The **Channel** joins in phase 47.

### Acceptance criteria

- [ ] Guard tests: a valid commit passes; `null` as the mapping, and each failure of
      the preview's request, fail. The package exports both.

**Reads**: extends `channels.test.ts` (named parts only: phase 19's guard, the one
to follow).

---

## Phase 47: Import in main

**User stories**: 51, 58, 70, 73, 75

### What to build

`commitImport` narrows the request, plans again and stores in one database
transaction the **Import** with its file name and **Today** and the **New rows**
with merchant and purpose as the bank wrote them. It throws and stores nothing for a
refused request, an unknown account, no CSV and an **Unreadable row** (Q8).
`import:commit` joins; `startApp` registers the handler.

### Acceptance criteria

- [ ] The **Channel** list holds `import:commit`.
- [ ] `commitImport`: the import's row and each **Transaction** as stored, spaces and
      capitals kept; the same file again adding an import and no **Transaction**; an
      overlapping one adding only its new rows; each refusal leaving the **Database**
      unchanged; what it stores equal in number to what the preview said.
- [ ] `startApp` answers `import:commit` on the **Database** it opened, and a refused
      one rejects.

**Reads**: extends `channels.test.ts`'s **Channel** list and `startApp.test.ts`'s
handler order and `rules:create` (both named parts only); follow
`mergeCategory.test.ts`.

---

## Phase 48: An import saves its bank profile

**User stories**: 39, 40, 70

### What to build

In the same transaction the commit stores a **New bank format** as a **Bank
profile** named after the target account, or the changed mapping of a known one,
its name kept (Q28).

### Acceptance criteria

- [ ] Tests: a new profile with name, **Header row** and mapping; the next preview
      of that bank detecting it; the same bank into another account keeping the name;
      a changed mapping stored for the next file; an unchanged one changing nothing;
      no profile after a refusal.

**Reads**: extends and follows phase 47's tests.

---

## Phase 49: An import keeps a corrected balance

**User stories**: 67

### What to build

In the same transaction the commit stores the corrections of phase 45.

### Acceptance criteria

- [ ] Tests: the example of Q20 through `createAccount`, `updateAccount` and the
      commit, `listAccounts` reading 1.500,00 €; rows after the correction moving the
      balance; an account without a correction getting none; a mortgage; none after a
      refusal.

**Reads**: extends and follows phase 48's tests.

---

## Phase 50: The fake answers a commit

**User stories**: 76

### What to build

`fakeImport` also answers `import:commit`, beside the preview's answer.

### Acceptance criteria

- [ ] **Stories**: a commit resolves with nothing and is recorded with its bytes and
      mapping; `pending` and `failing` work on the **Channel**.

**Reads**: extends and follows phase 25's **Stories**.

---

## Phase 51: Re-reading the accounts

**User stories**: 59 (the read)

### What to build

`useAccounts()` gains `reReadAccounts`, which reads the list again, resolves once it
has settled and never rejects.

### Acceptance criteria

- [ ] **Stories**: a second `accounts:list` and the changed account; pending until it
      has settled, the old list shown; a failed one resolving, the status `failed`; the
      same function after the list changes.
- [ ] `npm run verify:full` is green.

**Reads**: extends `useAccounts.stories.tsx`; follow its
`CreateWaitsForTheReRead`, `FailedReReadSetsFailed` and
`FunctionsKeptWhenTheListChanges`.

---

## Phase 52: ImportDoneCard

**User stories**: 52, 54, 55

### What to build

The card "Import complete", "Imported 20 rows into Sparkasse Giro": the check in its
accent square, the sentence with the uncategorised rows and the **Duplicates**, or
"Every row is categorised." without a **New row**, and the three buttons, *Review
uncategorised* only with an uncategorised row (Q31).

### Acceptance criteria

- [ ] **Stories**: 20 rows and 5 duplicates; one of each, in the singular; none of
      both; 1.234; each button reporting once; the square's size, colour and place, the
      row of buttons wrapping in a narrow card.

**Reads**: `ImportWizard.dc.html`, the block with `done`; follow phase 43's
**Stories**.

---

## Phase 53: The wizard stores the import

**User stories**: 51, 53, 56, 57, 58

### What to build

`api/commitImport/` calls `import:commit`. "Import 20 rows" sends the answered
preview's account, file and mapping through `useSettleWrite`; once stored, the
accounts are read again and the success snackbar shows for 6 s, also when the user
has left the page. A failure keeps the step and shows "Couldn't import the file"
(Q31). The wizard stays on its last step until phase 54.

### Acceptance criteria

- [ ] `commitImport` in `api/` sends one request and returns the **Bridge**'s
      promise.
- [ ] **Stories**: the exact request, a mapping chosen by the user included, then
      one `accounts:list`; the snackbar's texts for 20 rows, for one and for none,
      gone after its time; a second press while pending sending nothing; an import of
      0 rows sent.
- [ ] A rejected one keeps the step, the file and the mapping and re-reads nothing;
      the retry that succeeds removes the error and leaves other snackbars; the wizard
      unmounted while pending still gives its snackbar.

**Reads**: extends `ImportWizard.stories.tsx`; follow `RuleFormModal.stories.tsx`'s
`Save`, `SecondPressWhilePending`, `RejectedSave` and `SaveAfterRejectedSave` (named
parts only) and `useSettleWrite.stories.tsx`'s `SuccessAfterTheSenderLeft`.

---

## Phase 54: The done card, and "Import a CSV" end to end

**User stories**: 39, 52, 54, 59, 70

### What to build

A stored import shows the done card in place of the wizard, with the counts and the
account of the import that was sent, whatever the re-read of the accounts gives
(A7). *Go to dashboard* and *Review uncategorised* navigate; *Import another file*
starts afresh with the first account and a folded mapping. The **User flow** "Import
a CSV" runs against the built app (Q34, A8).

### Acceptance criteria

- [ ] **Stories**: the done card alone after an import, no Stepper and no footer; the
      two page ids through `onNavigate`; *Import another file* with an empty File step
      and the first account; the card shown after a failed re-read, and the read error
      once *Import another file* is pressed.
- [ ] `e2e/import-csv.spec.ts`, RED in this phase: create an account, choose an
      invented CSV from `fixtures/`, sent as Windows-1252, see its umlaut in "First
      row", import it, see the done card; after `relaunch()` import an overlapping one,
      its profile detected and its **Duplicates** skipped. No assertion reads a date of
      the real clock; the fixtures' days are all in the past.
- [ ] `npm run verify:full` is green.

**Reads**: extends `ImportWizard.stories.tsx`; follow phase 53's **Stories**,
`edit-rule.spec.ts`, and `createAccount.ts`, `openAccounts.ts` and
`waitOutSplash.ts` in `e2e/test-support/`.

---

## Slice E: the last import

## Phase 55: The age of an import

**User stories**: 69 (the text)

### What to build

`describeImportAge(lastImport, today)`: "today", "yesterday" or "3 days ago"; a day
after **Today** reads "today" (Q32, A6).

### Acceptance criteria

- [ ] Tests: 0, 1, 2 and 3 days; over the end of a month and of a year; over a
      change of the clocks; a later day.

**Reads**: `store.js`'s `importAge`; follow `describeGoal.test.ts`.

---

## Phase 56: The last import of an account

**User stories**: 69 (the data)

### What to build

The **Contract**'s `Account` gains `lastImport`, the day of its newest **Import** or
`null`; `listAccounts` reads it. The sample accounts and a created one have none, and
an update in the fake keeps it (A9).

### Acceptance criteria

- [ ] `listAccounts`: none; one; the newest day of several, whatever their order;
      only the account's own; an import of 0 rows counted; a malformed stored day
      throwing.
- [ ] The tests and **Stories** that hold a whole `Account` gain the field and change
      in nothing else.
- [ ] `npm run verify:full` is green.

**Reads**: extends `listAccounts.test.ts`, the one to follow; `fakeAccounts.ts`. The
literals are found with `settledFrom` or by the typecheck (named parts only:
`channels.test.ts`, `startApp.test.ts`, `AccountFormModal.stories.tsx`).

---

## Phase 57: Last import on the AccountCard

**User stories**: 69

### What to build

The card's Last import row reads `describeImportAge` in the text colour, **Today**
from `useToday`, or "No import yet" as now.

### Acceptance criteria

- [ ] **Stories**: today, yesterday, 3 days ago, each in the text colour; none, muted
      as now. The existing **Stories** of AccountCard, AccountList, AccountsPage and
      the App are unchanged and green.
- [ ] `npm run verify:full` is green.

**Reads**: extends `AccountCard.stories.tsx`; its `Positive` is the one to follow.
