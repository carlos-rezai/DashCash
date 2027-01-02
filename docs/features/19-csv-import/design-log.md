# 19 csv-import: design log

## Grill-me, 2026-12-26

### Background

Features 01 to 18 are merged. Accounts (11), categories (13) and rules (16) run
end to end. `ImportPage` shows only its title and subtitle and takes no props.
No transaction is stored anywhere; `packages/domain/src/import/` is empty.

Row 19 of `docs/feature-checklist.md`: "Import wizard steps 1, 2 and 5: file,
bank profile detection, column mapping, preview, duplicates, balance check,
summary, commit". Step 3 is 20, step 4 is 21, the archive of files is 23.

**Decided by the human**, not assumptions; every later planner follows them:

- **one component per ticket**;
- **shared helpers and base styles come first**;
- **tickets as small as in 16**, where still 12 of the 35 test-writing steps went
  over the 100k-token budget;
- **in every ticket the RED step runs Prettier, ESLint, typecheck, `lint:deps`
  and the full story suite (`npm run test:stories`) before its commit**.

The human's corrections to 11 (its Implementation Results D1 to D4) hold here
too: no invented value in the app, an error state for a failed read, an error
snackbar for a failed write that the same action's success removes.

Source text: `lib/store.js`, `docs/design/SPEC.md` (§3, §4 Import, "Import step
1, file slot"), `ImportWizard.dc.html`, `ImportPage.dc.html`, `docs/concept.md`
(CSV import). Target language: `CLAUDE.md`, `docs/conventions.md`,
`docs/ubiquitous-language.md`, `docs/quality-gates.md` and the code.

State on 2026-12-26 (checked):

- Stepper, StatTile, Card, Select, Tag, Button and Snackbar exist with every
  prop the wizard needs; the Icon has every glyph.
- `useSnackbars` has no `autoHide`: 11 D3 left it to the first feature that
  shows a success snackbar, which is this one.
- `MIGRATIONS` has versions 1 to 4. `accounts:list` computes the **Balance
  today** from the **Anchor** and its corrections.
- AccountCard always says "No import yet".
- `parseEuros` drops full stops and refuses a plus sign; `normaliseMerchant`
  exists (16).
- Node 24 decodes Windows-1252 and rejects invalid UTF-8 (tried).
- A feature module may import another one through its `index.ts`
  (`.dependency-cruiser.js`).

### Problem

Let the user bring a bank's CSV into an account: read any German bank's file,
map its columns once per bank, skip what is already stored, show what the import
will do, and store it, 1:1 with steps 1, 2 and 5 of `ImportWizard.dc.html`.

### Questions and Answers

**Scope**

1. *Feature name and number?* `csv-import`, row 19; folder
   `docs/features/19-csv-import/`, branch `feat/19-csv-import`; row status
   `in-progress`.
2. *What is in?* Reading and planning an import in the domain; a **Migration**
   and two **Channels**; the wizard with its File, Preview and Summary steps and
   the done card; ImportPage and its navigation; a **Balance today** that counts
   transactions; the AccountCard's Last import row (Q32); `autoHide`; shared
   helpers; one **End-to-end test** (Q34).
3. *What is out, and where does it go?* Rules, categories and the rules to save
   (20); recurring items and transfers (21); the **Sidebar** counter and the
   Uncategorised **Page** (22); ImportedFiles and keeping the original file (23,
   "Archive of original CSVs"); **Imported history** on the card's Sparkline
   (24); stale state and the reminder (28); BankProfiles (31).
4. *Which steps does the wizard show in 19?* **Assumption:** three, "File",
   "Preview" and "Summary", and the footer reads "Step 2 of 3". The Stepper, the
   number and the next label ("labelled with the next step", SPEC §4) all come
   from one list, into which 20 puts "Categories" and 21 "Recurring &
   transfers". Reason: the row names steps 1, 2 and 5; a step with nothing in it
   would be an invented screen. Overturn by five steps, two of them empty.
5. *Which test layers?* As 16 Q4: Vitest for the domain, the guards, the
   **Migration**, the db modules, the handlers and `api/`; **Story tests** for
   the components, hooks, page and styles; Playwright for the **User flow**. The
   issue-loop's agents write both the code and its tests; the PRD says so.

**Architecture**

6. *Who reads the file?* The **Renderer** takes the file from a file input or a
   drop and reads its bytes with the browser's `File`, which needs no Node and no
   new permission. **Assumption:** it sends the bytes to main, which decodes,
   plans and stores them with the domain's functions; the renderer parses
   nothing. Reason: duplicates and the balance check need the stored
   transactions, and main has to plan again when it stores, so one side does it;
   bytes let 23 keep the original unchanged. Overturn by planning in the
   renderer and sending rows.
7. *Which Channels and types?* **Assumption:**
   ```ts
   export type ImportFile = { name: string; content: Uint8Array };
   export type ImportRequest = {
     accountId: string; file: ImportFile;
     mapping: ColumnMapping | null;       // null: the profile's, or a guess
     today: string;                       // 'YYYY-MM-DD'
   };
   export type ImportCommit = ImportRequest & { mapping: ColumnMapping };
   export type MonthTotals = { spending: Cents; income: Cents };
   export type ImportPreview = {
     columns: string[];                   // the header row
     firstRow: string[];
     profileName: string | null;          // null: a new bank format
     mapping: ColumnMapping;              // the one used for this preview
     rowCount: number; unreadableCount: number;
     period: { from: string; to: string } | null;
     newCount: number; duplicateCount: number;
     totalSpending: Cents;                // of the new rows
     balanceCheck: { day: string; stated: Cents; calculated: Cents } | null;
     months: { current: MonthTotals; previous: MonthTotals };
   };
   // 'import:preview': { request: ImportRequest; response: ImportPreview | null }
   // 'import:commit':  { request: ImportCommit;  response: undefined }
   ```
   with one guard per request. `null` means the content is no CSV (Q10).
   Reason: one answer serves all three steps, and 20 can add its rows to it.
8. *What does a commit refuse?* A request that fails its guard, an unknown
   account, a file that is no CSV, and one with an unreadable row (Q14): it
   throws and stores nothing. Everything it writes is one transaction.

**Domain, `packages/domain/src/import/`**

9. *Which encoding?* **Assumption:** UTF-8, and Windows-1252 when the bytes are
   not valid UTF-8; a byte-order mark is dropped. `decodeCsv(content)`. Reason:
   German banks export both; the prototype's "Bäckerei Kamps" must survive.
   Overturn by asking the user.
10. *How is the text split?* `parseCsv(text)`: quoted cells, doubled quotes and
    line breaks inside quotes, LF or CRLF. **Assumption:** the delimiter is the
    first of semicolon, tab and comma that gives some row three filled cells;
    the **Header row** is the first of the rows with the most filled cells, so
    the lines some banks put above it are skipped. No such row, or none below
    it: no CSV. Reason: an import needs a date, an amount and a merchant; the
    prototype says only "header row read". Overturn by the first line alone.
11. *What is a Column mapping?* The five fields of `ImportWizard.dc.html`, each
    naming a column by its place, or none:
    ```ts
    export type ColumnMapping = {
      date: number | null; amount: number | null; merchant: number | null;
      purpose: number | null; balance: number | null;
    };
    ```
    **Assumption:** date, amount and merchant are needed; purpose and balance
    may be none. Reason: store.js's Visa profile (`p3`) has neither, though the
    prototype marks only Balance "(optional)". A place, not a name, because two
    columns may share one.
12. *What does a new bank start with?* **Assumption:** `guessMapping(columns)`
    looks for the names of store.js's four profiles, in any case: date
    "Buchungstag", "Buchungsdatum", "Belegdatum", "Datum"; amount "Betrag",
    "Betrag (€)"; merchant "Beguenstigter/Zahlungspflichtiger", "Empfänger",
    "Beschreibung", "Text"; purpose "Verwendungszweck"; balance "Saldo"; none
    otherwise. Reason: the prototype shows a new bank's Selects already filled;
    these are the only names a source gives. Overturn by five empty Selects.
13. *How are a day and an amount read?* `parseBankDay`: "25.10.2026",
    "25.10.26" (20xx) and "2026-10-25", real calendar days only.
    `parseBankAmount`: German notation through `parseEuros`, also with a leading
    plus, "€" or "EUR". **Assumption:** an amount with a decimal point ("6.80")
    is unreadable. Reason: `parseEuros` drops full stops, so it would become
    680,00 €; money must fail loudly, never by a factor of 100. Overturn by
    reading a point as the decimal sign.
14. *Which rows count?* **Assumption:** a row whose day and amount both read is
    a transaction. One where neither reads is a footer or a blank line and is
    left out. One where only one reads is an **Unreadable row**; if no row reads
    at all, or date, amount or merchant has no column, every row is one. "Rows
    in file" counts transactions and unreadable rows. Any unreadable row blocks
    the import (Q23). Reason: a money row must never go missing silently.
    Overturn by skipping them with a count.
15. *What is a Duplicate?* `docs/concept.md`: the same day, amount, normalised
    merchant and purpose as a stored transaction of the same account; identical
    rows within one file are counted. So with 1 stored and 2 in the file, one is
    a duplicate and one is new. **Assumption:** the purpose is compared as text
    with its spaces collapsed, not normalised. Reason: `normaliseMerchant` drops
    digits, and an order number is what tells two purchases apart. Overturn by
    normalising it.
16. *Total spending?* The sum of the new rows below 0 (`spendTotal`); shown as
    an Amount, so red.
17. *Which months does the summary compare?* The month of **Today** ("Oct to
    date") with the one before ("in September"). **Assumption:** of the target
    account: its stored transactions and the new rows together. Reason: the
    sample's totals differ from the sum of its rows, and its 500 € of income is
    the allowance, which only one account sees as income. Overturn by the file
    alone.
18. *Which balance does the CSV state?* The balance column of the newest row,
    for that row's day. **Assumption:** the newest is the first row when the
    first row's day is the same as or later than the last row's, else the last
    row. Reason: a file runs one way, and most run newest first. No balance
    column or an unreadable cell: no check.
19. *Which balance does DashCash calculate?* `computeBalanceOn(day, …)` in
    `accounts/`, with the new rows included ("for that date"):
    ```
    on or after the Anchor day:  Anchor + corrections up to the day
                                 + transactions after the Anchor day, up to it
    before the Anchor day:       Anchor − transactions after the day,
                                 up to the Anchor day
    ```
    (`docs/concept.md`, Anchor.) **Assumption:** the **Anchor** holds at the end
    of its day, so a transaction of that day is history. The warning shows only
    when stated and calculated differ ("A mismatch shows a warning").

**The balance after an import**

20. *What does an import do to the Balance today?* It is the **Anchor** plus the
    corrections plus the transactions after the **Anchor day**. Rows up to that
    day only explain the past. **Assumption:** the same holds for a balance the
    user corrected later: for new rows dated after the Anchor day and not after
    a **Balance correction**, the import adds a correction of the opposite sum on
    the day of the first correction that is not before them. Example: balance
    1.480,00 €, corrected on 26 Oct to the bank's 1.500,00 €; the next CSV brings
    the missing +20,00 € of 20 Oct; without this the balance would read
    1.520,00 €. Domain: `computeImportCorrections`. Reason: "older months stay as
    they were", and the balance the user typed was right that day. Overturn by
    adding every row after the Anchor day.
21. *And a mortgage?* Its **Restschuld** is stored positive, and a payment the
    bank books as +955,00 € lowers it. **Assumption:** transactions are stored
    with the bank's sign; for a mortgage the balance functions subtract them,
    and the stated balance is compared without its sign. Reason: 21 finds a
    transfer by "opposite amounts between your accounts", which needs the bank's
    signs. So `updateAccount` stores a new type before it computes its
    correction. Overturn by turning a mortgage's amounts round at the import.

**Main process**

22. *Which schema?* **Assumption:** **Migration** 5, `create the import tables`:
    ```sql
    CREATE TABLE bank_profiles (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      columns TEXT NOT NULL UNIQUE,   -- the header row, JSON
      mapping TEXT NOT NULL           -- JSON
    );
    CREATE TABLE imports (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      file_name TEXT NOT NULL,
      imported_day TEXT NOT NULL
    );
    CREATE TABLE transactions (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      import_id TEXT REFERENCES imports(id) ON DELETE SET NULL,
      day TEXT NOT NULL,
      cents INTEGER NOT NULL,
      merchant TEXT NOT NULL,
      purpose TEXT NOT NULL
    );
    CREATE INDEX transactions_by_account ON transactions(account_id, day);
    ```
    Merchant and purpose are stored as the bank wrote them. Reason: deleting an
    account removes its imports (11 Q27); 23 can delete a file and keep its
    transactions. 20 adds the category column with the merge that moves it, 23
    what its table shows. Values are checked in code (11 Q27). db modules:
    `planImport` (shared), `previewImport`, `commitImport`.

**Renderer: components**, in `renderer/features/import/` (SPEC §1)

23. *Which React components?* **Assumption:** `ImportWizard`; `FileStep` with
    `TargetAccountCard` and `FileCard`; `PreviewStep` with `BalanceCheckNotice`
    and `ColumnMappingCard`; `SummaryStep`; `ImportDoneCard`. Reason: SPEC §1
    names the steps; the parts are the cards of `ImportWizard.dc.html`, split so
    that a ticket builds one (Background). What the user sees stays that of the
    prototype.
24. *Which props does the wizard take?* `onNavigate` (SPEC §3).
    **Assumption:** not `initialStep`, a preview tweak the app never sets, nor
    `initialAccount`, which comes with the first *Import* link of an account
    (24, 28). Reason: every prop needs a story that fails without it, and the
    app cannot reach these. Overturn by building both.
25. *Step 1, Target account?* One radio-like tile per account in list order
    (`aria-pressed`, name, type label), the first one chosen: store.js falls
    back to `accounts[0]`. While the accounts load, the wizard shows nothing;
    when their read failed, only the inline Snackbar "Couldn't load your
    accounts" (11 D2). **Assumption:** without any account the card is empty and
    *Next* stays disabled. Reason: the prototype has no such state and no copy
    for it. Overturn by a line that points to the Accounts page.
26. *Step 1, CSV file?* As the prototype: the dashed drop zone, a click or a
    drop; then the slot with name, size ("8,4 KB · header row read"), the
    profile Tag, *Replace file* and *Remove*; the tint while a file is over it.
    The Tag reads "<name> detected" (accent, `check`) or "New bank format"
    (warning, `info`). **Assumption:**
    - the slot shows a file once its preview has arrived, so a bad file never
      replaces a good one, and no loading state is invented;
    - only the first of several dropped files counts, and a drop without a file
      does nothing (the prototype would then show its sample);
    - sizes are KB of 1024 bytes with one decimal.
27. *Which file is refused?* One whose name does not end in ".csv", in any case
    (the prototype's error snackbar, verbatim, key `import-error`).
    **Assumption:** a `.csv` that is no CSV (Q10) gets the same one; a preview
    that fails for another reason gets its title alone, "Couldn't read <name>".
    A file read well removes the error (11 D4).
28. *How is a Bank profile detected, named and saved?* A saved profile whose
    header row equals the file's. A fresh app has none, so each bank is asked
    once ("only the first time per bank", `docs/concept.md`). The commit saves a
    new profile, or the changed mapping of a known one. **Assumption:** it is
    named after the account it was first used for ("Sparkasse Giro detected").
    Reason: the prototype never asks for a name, and store.js's "Sparkasse
    CSV-CAMT V2" is sample data. The prototype's "every credit card is a new
    format" stands in for real detection. Overturn by shipping known formats
    with their names.
29. *Step 2?* The four StatTiles, the balance notice when there is a difference,
    and the mapping card, verbatim: open for a new format ("Map the columns once
    for this bank"), else collapsed ("Saved profile · <name>", *Show mapping*).
    The Selects offer every named column and "(none)"; "First row" shows that
    cell as the file has it. Each choice asks for a new preview.
    **Assumption:** with an **Unreadable row** an inline error Snackbar stands
    above the mapping, "Couldn't read 3 of 25 rows", "Check the column
    mapping.", the mapping is open and *Next* is disabled. Reason: red is for
    errors that block (SPEC §4), and `CLAUDE.md` wants the error state.
    *Next* is also disabled while the answer for the current choice is missing.
30. *Step 5?* The whole step, 1:1: four tiles and two cards. **Assumption:**
    what 20 and 21 will fill shows its true count of today: "Rules to save" 0
    with "No new rules. Every categorised row matched an existing rule.", "0
    payees marked as recurring", "0 transfers linked to your other accounts";
    every new row is "Left uncategorised". The list of rules comes with 20.
    Reason: the row gives this step to 19, and the zeros are true, as **Hits**
    in 16 Q19. Overturn by leaving out these parts until 20 and 21, as 11 D1 did
    with the card's rows. **Assumption:** the spending hint reads "… more" when
    this month is above the last; the prototype only knows "less" and would show
    a negative amount.
31. *Import, done, errors?* "Import 20 rows" stores the import through
    `useSettleWrite`, then re-reads the accounts; then the done card and the
    success snackbar (6 s), verbatim. **Assumption:**
    - singulars where the prototype has only plurals ("Import 1 row", "1 row is
      left uncategorised.", "1 duplicate was skipped."), numbers through
      `formatCount` (13 A1);
    - "Import 0 rows" is allowed: it proves the account is up to date, which 28
      reads;
    - a failed import keeps the step and shows "Couldn't import the file", key
      `import-commit`.

    *Go to dashboard* and *Review uncategorised* navigate; the latter's **Page**
    is empty until 22. *Import another file* starts afresh, with the first
    account.
32. *Does the AccountCard still say "No import yet"?* **Assumption:** no.
    `Account` gains `lastImport: string | null` (the newest `imported_day`), and
    the card reads "today", "yesterday" or "3 days ago" in the text colour
    (store.js `importAge`; domain `describeImportAge`). The stale colour and the
    limits stay in 28. Reason: the sentence would become untrue with the first
    import, and 11 D1 allows no such value. Overturn by leaving the row to 28.
33. *What changes in ImportPage and the App?* ImportPage takes `onNavigate`
    (SPEC §3, Pages) and shows the wizard; the App passes its navigation. The
    wizard's state is lost when the user leaves the page, as in the prototype.

**Tests and tickets**

34. *Which end-to-end test?* **Assumption:** one, `import-csv.spec.ts`: create an
    account, import an invented CSV from `fixtures/`, see the done card; after
    `relaunch()`, import an overlapping one: the profile is detected and the
    duplicates are skipped. No assertion reads a date of the real clock. Reason:
    one **User flow** a feature is enough here, and a second test would pass at
    once, so it could not be RED.
35. *Which shared code comes first?* `autoHide` in `useSnackbars`; the utils
    `readIsoDay`, `formatMonthName` and `formatFileSize`; the base style for a
    row of four StatTiles, which steps 2 and 5 share; the story helper
    `test-support/fakeImport/` (store.js's `importSample` as a preview, a sample
    file, the handlers of both **Channels**), which `installFakeAccounts` takes
    through its `handlers`.
36. *How are the tickets cut?* By the human's scope (Background) and 16 Q36: a
    ticket writes the tests of one domain module, the **Migration**, one db
    module with its **Channel**, one helper or hook, or one state group of one
    component; it names the tests to read (16 A4).
37. *Which findings may the RED checks still show?* **Assumption:** those of 16
    Q37: only what a module, export, prop, field or **Channel** the ticket is
    still to build causes; in the full story suite only the ticket's own new
    **Stories** may fail, and those that cannot load because of such an import.
    Reason: a RED test must fail, and any other failure is a side effect the
    human wants found before the commit.
38. *Gate files?* None, nor anything under `.claude/`. The additions to the
    gate-maintenance-2 row are the pipeline session's.

### Design

```mermaid
flowchart TB
  subgraph domain["packages/domain"]
    read["import: decodeCsv, parseCsv, columnMapping, parseBankDay, parseBankAmount, readImportRows"]
    plan["import: findDuplicates, findStatedBalance, sumMonths, computeImportCorrections, describeImportAge"]
    bal["accounts/balanceToday, computeBalanceOn"]
    plan --> read
  end
  subgraph main["Main process"]
    pi["db/planImport"] --> prev["db/previewImport"]
    pi --> com["db/commitImport"]
    com --> mig["Migration 5"]
  end
  contract["contract: import:preview, import:commit, Account.lastImport"]
  subgraph renderer["features/import"]
    wiz["ImportWizard"] --> fs["FileStep"]
    wiz --> ps["PreviewStep"]
    wiz --> ss["SummaryStep"]
    wiz --> dc["ImportDoneCard"]
    wiz --> hook["useImportPreview"] --> api["api/*"]
  end
  pi --> plan
  pi --> bal
  api -->|Bridge| contract --> prev
  contract --> com
  wiz --> acc["features/accounts: useAccounts"]
```

| Path | Change |
| --- | --- |
| `packages/domain/src/import/` | reading, planning, import age ✅ |
| `packages/domain/src/accounts/` | balance with transactions, balance on a day ✅ |
| `packages/contract/src/channels/` | types, guards, two **Channels**, `lastImport` ✅ |
| `main/db/migrations/`, `main/db/<planImport, previewImport, commitImport>/`, `main/startApp/` | schema, plan, writes, handlers ✅ |
| `main/db/listAccounts/`, `main/db/updateAccount/` | transactions in the balance, `lastImport`; the type first ✅ |
| `renderer/features/import/` | the components of Q23, `useImportPreview/`, `api/`, `index.ts` ✅ |
| `renderer/features/accounts/` | `useAccounts` exported with `reReadAccounts`; AccountCard's Last import ✅ |
| `renderer/pages/ImportPage/`, `renderer/App/App/` | the wizard, `onNavigate` ✅ |
| `renderer/hooks/useSnackbars/`, `utils/`, `styles/`, `tokens/theme/`, `test-support/` | shared code ✅ |
| `e2e/import-csv.spec.ts`, `fixtures/` | flow, invented CSVs ✅ |

Alternatives:

- ✅ Main plans, twice. ❌ The renderer plans: it would need every stored
  transaction, and main could not trust the rows it gets.
- ✅ A correction that offsets explained rows. ❌ Storing the balance typed as a
  new **Anchor**: changes 11's schema and its history.
- ✅ An unreadable row blocks. ❌ Skipping it: money goes missing silently.
- ✅ No profile in a fresh app. ❌ store.js's four: sample data in the app.

### Implementation Plan

Shared first:

1. **`autoHide`** in `useSnackbars`.
2. **Utils**: `readIsoDay`, `formatMonthName`, `formatFileSize`.
3. **StatTile row** base style.

Then the thinnest path, a file whose rows show in the preview:

4. **Reading** (domain): `decodeCsv`, `parseCsv`, `columnMapping` with the guess,
   `parseBankDay`, `parseBankAmount`, `readImportRows`.
5. **Migration** 5.
6. **Preview in main**: types, guard, `planImport` without duplicates and
   balance, `import:preview`.
7. **Fake import** story helper.
8. **`useImportPreview`**.
9. **FileStep**: TargetAccountCard; FileCard's drop zone; its file slot; its
   errors.
10. **PreviewStep**: tiles; ColumnMappingCard; unreadable rows.
11. **ImportWizard** with two steps; ImportPage and the App.

Duplicates and balance:

12. **`findDuplicates`**; the plan uses it.
13. **Balance** (domain): transactions in it, a mortgage, `computeBalanceOn`,
    `findStatedBalance`; `listAccounts` and `updateAccount`.
14. **Balance check** in the plan; BalanceCheckNotice.

Summary and commit:

15. **Months** (domain); the plan uses them.
16. **SummaryStep**.
17. **`computeImportCorrections`**; **commit in main**, `import:commit`.
18. **`reReadAccounts`**; the wizard stores the import; ImportDoneCard;
    "Import a CSV" RED.
19. **Last import**: `describeImportAge`, `Account.lastImport`, AccountCard.

Until 17 and 18 land, the wizard's last button does nothing.

### Trade-offs

- Easier: 20 and 21 add a step to one list and their data to one plan; 23, 24
  and 28 find transactions, their import and its day stored; any bank with a
  date, an amount and a merchant column works.
- Harder: each mapping change sends the whole file again; a bank whose CSV
  uses a decimal point or separate debit and credit columns cannot be imported;
  23 must offset a deleted file's rows as Q20 does; until 20 every row is
  uncategorised, and until 22 nothing lists them.
- Out of scope: categories and rules, recurring items, transfers, the archive,
  stale imports, managing profiles, other notations, a starter set of formats.

### Assumptions from write-a-prd

- **A1. An amount is read only in strict German notation.** **Assumption:**
  `parseBankAmount` takes full stops only between groups of three digits and at
  most two decimals; anything else is unreadable. Reason: Q13 refuses "6.80"
  because `parseEuros` drops full stops, but "1,234.56" would pass it as 1,23 €
  and "1,234" as 1,23 €, the same silent error. Overturn by refusing only a
  decimal point.
- **A2. A line without a filled cell is never a row.** **Assumption:** `parseCsv`
  drops it. Reason: Q14 leaves blank lines out, but counts every row as
  unreadable when a needed field has no column; blank lines would then inflate
  "Couldn't read 25 of 25 rows". Overturn by keeping them as rows.
- **A3. A failed preview goes back to the last answered choice.** **Assumption:**
  when a preview fails, the file, the account and the mapping return to those of
  the last answer; only the newest request counts, and *Remove* and *Import
  another file* drop one still on its way. Reason: Q26 says a bad file never
  replaces a good one, but not what a failed preview after a new account or
  column does; otherwise *Next* would stay disabled with nothing to retry.
  Overturn by keeping the new choice and a *Next* that stays disabled.
- **A4. How long the user's mapping lasts.** **Assumption:** a mapping the user
  chose stays when the target account changes and ends with the file; an opened
  mapping card stays open until *Import another file*. Reason: the prototype
  keeps both in the wizard's state, but has only one file, and another file has
  other columns. Overturn by starting from the profile or the guess after each
  change.
- **A5. How a file is picked.** **Assumption:** the drop zone and *Replace file*
  open one hidden file input that offers ".csv" files; a file whose bytes the
  browser cannot read, such as a dropped folder, gets the title-only error of
  Q27. Reason: the prototype only pretends to choose, and a file input is what
  Q6 names. Overturn by offering every file.
- **A6. A Last import later than Today reads "today".** **Assumption:** so it is
  when the computer's clock was set back. Reason: store.js would show "-2 days
  ago". Overturn by showing nothing special for it.
- **A7. The done card does not depend on the re-read of the accounts.**
  **Assumption:** it keeps the account's name and the counts of the import that
  was sent, and shows them also when the accounts cannot be read again; the read
  error appears after *Import another file*. Reason: Q25 shows only the error
  when that read failed, which would hide that the import is stored and invite a
  second one. Overturn by letting the error win.
- **A8. The end-to-end test sends its first file as Windows-1252.**
  **Assumption:** the test encodes the UTF-8 fixture itself and checks the umlaut
  in the mapping's "First row". Reason: the unit tests run in Node, and only the
  **App build** shows that Electron decodes it too; a fixture in that encoding
  could not be edited with the agents' tools. Overturn by sending it as UTF-8.
- **A9. The sample accounts have no Last import.** **Assumption:**
  `SAMPLE_ACCOUNTS` carry `null`, and a **Story** that needs a day sets it.
  Reason: store.js gives each account a day, but the existing **Stories** show
  "No import yet" (11 D1). Overturn by store.js's days, and updating those
  **Stories**.
- **A10. A Contract guard is a ticket's piece of its own.** **Assumption:** beside
  the pieces of Q36, a ticket may hold only one guard with its types; a plan step
  that holds two pieces becomes two tickets. Reason: 16 had to cut its create
  ticket that way (its I1), and the **Contract**'s and `startApp`'s tests are now
  1.603 and 1.883 lines long. Overturn by keeping the guard with its **Channel**.

### Assumptions from prd-to-plan

- **P1. One phase is one ticket; the vertical slices are groups of phases.**
  **Assumption:** `plan.md` has 57 phases, cut by the PRD's "Scope of a ticket":
  shared helpers and base styles (1–5), a file on the Preview step (6–24 in main,
  25–39 on screen), **Transactions** in an **Account**'s balance (40–41), the
  Summary step (42–44), the **Import** (45–54) and the **Last import** (55–57).
  Pieces the PRD names once are cut further: `useImportPreview` into a file and
  later changes of the choice (26, 27); `planImport` into four (20–23);
  `commitImport` into rows, **Bank profile** and corrections (47–49); the wizard's
  storing into the write (53) and the done card with the **End-to-end test** (54).
  In between, nothing calls an unfinished `import:commit`, and after 53 a stored
  import leaves the wizard on its last step. Reason: a phase through every layer would break the human's scope, and
  16's plan cut its phases the same way (its P1). Overturn by merging neighbouring
  phases.
- **P2. The total spending is a domain function of its own.** **Assumption:**
  `import/sumSpending/` (phase 12), which the PRD's domain list does not name.
  Reason: `CLAUDE.md` keeps all money math in `packages/domain` with tests, and Q16
  only says what is summed. Overturn by letting `sumMonths` or `planImport` give it.
- **P3. The parts of the wizard take props; only ImportWizard uses the hooks.**
  **Assumption:** the steps and their cards get what they show and their callbacks
  as props, and `useImportPreview` shows its own `import-error` snackbar. Reason:
  SPEC §3 gives props to the wizard alone, and the wizard step, the opened mapping
  and the choice must outlive the step on screen (A4); it also lets a ticket build
  one part without the others. Overturn by a context the parts read.
- **P4. Withdrawn.** It let main answer stand-ins for the **Duplicates**, the
  **Balance check** and the months while the feature was being built. The human's
  decision below replaces it.
- **P5. The fake's answer to a commit is a phase of its own.** **Assumption:**
  `fakeImport` answers `import:preview` in phase 25 and `import:commit` in 50, not
  both at once as Q35 says. Reason: a **Channel** can be answered only once the
  **Contract** has it, which is after the shared code. For the same reason
  `fakeImport` stands in slice A and not among the first phases. Overturn by moving
  the import types and both **Channels** to the front.

**Decided by the human** on 2026-12-26, not an assumption: 19 stays one feature, and
`import:preview` never answers a stand-in. So everything an **Import preview** needs
is built before the **Channel** joins in phase 24: `findDuplicates`, the balance
functions, `findStatedBalance` and `sumMonths` (14–18), then the four phases of
`planImport` (20–23). This departs from the order of the Implementation Plan's steps
6 and 12 to 15.

- `planImport` has no caller before phase 24. Its plan is a type of its own, not an
  `ImportPreview`, and what a phase has not built yet is missing from that type. Phase
  20 gives the columns, the first row, the profile, the mapping, the readable rows,
  their number with the unreadable ones and the period; 21 adds the **New rows**, the
  number of **Duplicates** and the total spending; 22 the **Balance check**; 23 the
  months.
- From phase 24 on, a **Balance check** of `null` means that the file states no balance
  that can be read (Q18), and a month of 0 that nothing was booked in it.

### Assumptions from prd-to-issues

- **I1. The plan's 57 phases become 71 tickets.** **Assumption:** a phase whose tests
  look like more than one 100k-token step is split; none is merged. Measured by the
  lines 16's RED commits added: its 12 largest, from 329 lines on, are as many as the
  steps that went over. Split are `planImport`'s first phase (20: tickets 20, 21),
  `useImportPreview` (26: 27, 28; 27: 29, 30), the first **Stories** of a visible
  component (28: 31, 32; 29: 33, 34; 30: 35, 36; 32: 38, 39; 37: 44, 45; 38: 46, 47;
  52: 62, 63), the commit from its **Channel** (47: 56, 57), its write from its
  snackbar (53: 64, 65) and the done card (54: 66 with the **End-to-end test**, 67,
  68). Not split: the **Migration** (13), whose cascade could never be RED on its own,
  and `Account.lastImport` (56), whose literals must change at once. Overturn by
  merging a pair.
- **I2. `onNavigate` comes with the first button that navigates.** **Assumption:**
  ImportWizard, ImportPage and the App get it in ticket 67, not in 44 and 48 as phases
  37 and 39 would have it. Reason: until then nothing calls it, so ESLint reports an
  unused prop and no **Story** could fail without it (`CLAUDE.md`, Tests). Overturn by
  passing it from ticket 48 on.
- **I3. "No import yet" keeps its accent colour.** **Assumption:** the plan's phase 57
  calls it muted "as now", but the card and the prototype show accent 600, so ticket 71
  keeps that. Overturn by the muted colour.
- **I4. A file chosen without any account is no special case.** **Assumption:** main
  refuses the empty account, and the title-only error of Q27 shows (ticket 27).
  Reason: Q25 leaves the drop zone usable without an account, and no source gives a
  copy for it. Overturn by a drop zone that is disabled without an account.

### Corrections by the human

Given on 2026-12-26, before the build; none is an assumption. Each wins over the
sections above, the PRD, `plan.md` and the prototype where they differ, and the
tickets follow them. The real exports are those of Postbank, Sparkasse and Renault
Bank. Their header rows may stand verbatim in fixtures and tests; every row is
invented:

```
Postbank:
Buchungstag;Wert;Umsatzart;Begünstigter / Auftraggeber;Verwendungszweck;IBAN / Kontonummer;BIC;Kundenreferenz;Mandatsreferenz;Gläubiger ID;Fremde Gebühren;Betrag;Abweichender Empfänger;Anzahl der Aufträge;Anzahl der Schecks;Soll;Haben;Währung
Sparkasse:
"Auftragskonto";"Buchungstag";"Valutadatum";"Buchungstext";"Verwendungszweck";"Glaeubiger ID";"Mandatsreferenz";"Kundenreferenz (End-to-End)";"Sammlerreferenz";"Lastschrift Ursprungsbetrag";"Auslagenersatz Ruecklastschrift";"Beguenstigter/Zahlungspflichtiger";"Kontonummer/IBAN";"BIC (SWIFT-Code)";"Betrag";"Waehrung";"Info"
Renault Bank:
Bezeichnung Auftragskonto;IBAN Auftragskonto;BIC Auftragskonto;Bankname Auftragskonto;Buchungstag;Valutadatum;Name Zahlungsbeteiligter;IBAN Zahlungsbeteiligter;BIC (SWIFT-Code) Zahlungsbeteiligter;Buchungstext;Verwendungszweck;Betrag;Waehrung;Saldo nach Buchung;Bemerkung;Gekennzeichneter Umsatz;Glaeubiger ID;Mandatsreferenz
```

- **C1. The Header row is found, and the table ends before a closing balance line.**
  Lines before the **Header row** (account details, period, balance) and after the
  table (a closing balance line) are ignored and never count as **Unreadable rows**.
  Q14 applies only to the rows inside the table. Replaces Q14's "one where neither
  reads is a footer" and completes Q10.
- **C2. Encodings and quoting.** Files in Windows-1252 and in UTF-8, with or without a
  byte-order mark, are read correctly, umlauts included, and so are quoted fields.
  Confirms Q9 and Q10, which were assumptions, and makes them binding.
- **C3. A Sparkasse row whose Info reads "Umsatz vorgemerkt" is not imported.** The
  preview shows how many were left out and why. Adds a third kind of row to Q14.
- **C4. Postbank's amount comes from Betrag only,** never from Soll or Haben. Narrows
  Q12 and Q29's "every named column".
- **C5. Renault Bank's Saldo nach Buchung feeds the Balance check.** Extends the
  names of Q12, for Q18.
- **C6. A Duplicate is never skipped silently.** The preview shows each suspected
  **Duplicate**, and the user decides per row; the default is to skip it. Replaces
  Q15's silent skipping. What makes a row a **Duplicate** stays as in Q15.
- **C7. What rules, recurring items and transfers will fill is hidden until the
  feature that fills it,** not shown as 0 (honest empty states, 11 D1). Replaces
  Q30's zeros.
- **C8. The success snackbar's 6 seconds are an injectable delay,** so its **Story**
  runs without a real wait. Replaces the real wait of the ticket for the success
  snackbar and of the one for `autoHide`.

### Assumptions from the corrections

- **E1. How the end of the table is recognised.** **Assumption:** only by its words.
  Going up from the last line, a line is a **Closing line** as long as its first
  filled cell starts with one of "Kontostand", "Saldo", "Endsaldo", "Schlusssaldo",
  "Abschlusssaldo", "Anfangssaldo", "Summe" and "Gesamtsumme", also after "Letzter",
  "Neuer", "Alter" or "Aktueller", and holds nothing else but a day, an amount, a
  currency, a colon and "am", "vom", "per" or "zum". Its other cells are not looked
  at, so it may hold a readable date or amount in any column. Every other line below
  the **Header row** is a row of the table, the last one included: damaged or cut
  short, it is an **Unreadable row** and blocks the **Import**. Reason: a shorter
  line or one without a date may be a damaged row, and money must never go missing
  silently; only the words are proof. The price: a bank that ends its file with
  another note cannot be imported until that note is known here. Overturn by more
  words, or by ignoring what stands below a **Closing line**.
- **E2. A row inside the table is readable or an Unreadable row, never left out.**
  **Assumption:** also one where neither the day nor the amount reads. Lines without
  a filled cell stay out (A2). A quoted cell that is never closed makes the file no
  CSV. Reason: C1 limits Q14 to the table, so its "footer" has no case left, and an
  open quote would swallow all rows after it. Overturn by Q14's footer inside the
  table.
- **E3. The names `guessMapping` knows.** **Assumption:** Q12's names, and merchant
  also "Begünstigter / Auftraggeber" and "Name Zahlungsbeteiligter", balance also
  "Saldo nach Buchung". A name matches as a whole, in any case and without outer
  spaces, so "Wert", "Valutadatum", "Buchungstext", "Abweichender Empfänger", "Soll",
  "Haben" and "Lastschrift Ursprungsbetrag" are never taken. The guess (places from
  0) is for Postbank date 0, amount 11, merchant 3, purpose 4, no balance; for
  Sparkasse 1, 14, 11, 4, none; for Renault Bank 4, 11, 6, 10, 13. Reason: C4, C5 and
  the three header rows. Overturn by adding or removing names.
- **E4. Soll and Haben are never offered as the amount.** **Assumption:** for every
  bank: the Amount Select leaves out columns of these names, and main refuses a
  mapping that names one. Reason: "never" would otherwise end at the user's first
  click, and such a column often has no sign, so spending would become income.
  Overturn by offering them again.
- **E5. What a Pending row is, and where it counts.** **Assumption:** a row whose cell
  in a column named "Info" reads "Umsatz vorgemerkt", both in any case and without
  outer spaces. The column is found by its name in the **Header row**, not through
  the **Column mapping**, and these rows are taken out before the mapping is applied,
  so no mapping brings them back. They count in "Rows in file" and nowhere else: not
  in the period, the **Duplicates**, the **New rows**, any sum, the months, the
  **Stated balance** or the **Unreadable rows**, even with a broken date. So "Rows in
  file" is the sum of **New rows**, skipped **Duplicates**, **Pending rows** and
  **Unreadable rows**. Reason: the number then fits the file, and once booked such a
  row comes with a later file, often with another day. Overturn by leaving them out
  of "Rows in file" too.
- **E6. How the preview says so.** **Assumption:** an inline info Snackbar, "2 rows
  left out" with "Marked “Umsatz vorgemerkt” by your bank: not booked yet. A later
  file brings what is booked.", below the **Balance check**. Reason: the prototype
  has no such state; the inline Snackbar is what Q29 took for the **Unreadable
  rows**, and info is its tone for what needs no action. Overturn by a hint in the
  "Rows in file" tile.
- **E7. How a choice per row travels.** **Assumption:** a row is known by its place:
  its number, from 0, among the rows below the **Header row** that are no **Pending
  rows** and no **Closing lines**. That depends on the file alone, not on the
  account or the mapping. `ImportRequest`, and with it `ImportCommit`, gains
  `keptDuplicates: number[]`, the places of the **Duplicates** to import anyway, `[]`
  by default. The guard asks for whole numbers from 0 without repeats, and main
  refuses a request that names a row which is no **Duplicate**, for the preview and
  the commit alike. `ImportPreview` gains `duplicates` (all suspected ones, with
  place, day, amount, merchant and purpose), `skippedCount` in place of
  `duplicateCount`, and `pendingCount`. A **Kept duplicate** is a **New row** in
  every figure: new rows, total spending, months, **Balance check**, "Import 21
  rows", done card and snackbar. Each choice asks for a new preview, as a column
  does. Reason: main plans twice and must be able to check what it stores (Q6, Q8).
  Overturn by sending whole rows.
- **E8. What resets the choices.** **Assumption:** another file, another account,
  another column, *Remove* and *Import another file*; going back and forth keeps
  them. A change that fails goes back to the last answered choice, these included
  (A3). Reason: each of these changes which rows are suspected at all, and a kept
  place could then name a row the user never saw. Overturn by keeping those that are
  still suspected.
- **E9. What the list of Duplicates is modelled on.** **Assumption:** the prototype has
  none. It is a Card like "Column mapping", with the table of its Categories step
  (`.table`: "Date", "Merchant · purpose" with the purpose faint below, "Amount" at
  the right) and, as the last cell, the Checkbox its Recurring & transfers step puts
  at the end of a row, labelled "Import anyway" and not checked at first. Kicker
  "Suspected duplicates", title "Skipped unless you import them anyway"; no new
  **Token**. It stands below the notices and above the mapping, shows every
  **Duplicate** without scrolling inside, and is absent without one. Reason: SPEC's
  own parts, so 1:1 in look if not in place. Overturn by a filter or a fold.
- **E10. What remains of the Summary step.** **Assumption:** three tiles, "Spending",
  "Income" and "Left uncategorised", which is true already; the tile "Rules to save"
  and both cards are hidden. `StatTileRow` shares the row equally among the tiles it
  holds, so four look as in the prototype and three fill the same width. The target
  account of user story 45 stands below the tiles as the prototype's own line,
  "Target: Sparkasse Giro", 14 px and muted, without the card, whose title "Recurring
  and transfers" would name what is hidden. User story 44 now means: the summary
  names no rules, recurring items or transfers, since none are saved. 20 brings its
  tile and card, 21 its card and moves the line into it. Overturn by a card of its
  own for the target.
- **E11. How the delay is injected.** **Assumption:** `SnackbarsProvider` takes an
  optional `startTimer(run, delay)`, which returns a function that stops the timer;
  the default is the browser's `setTimeout`. The wizard always passes `autoHide:
  6000`. A **Story** injects a timer it runs itself and reads the delay it was given,
  so it proves the 6 seconds without waiting. Reason: a prop of the wizard would be
  one no caller sets, and could not prove the app's own value. Overturn by a prop
  with the delay on ImportWizard.
- **E12. The tickets after the corrections.** **Assumption:** 79 instead of 71. New are
  08, 12, 17, 33, 46, 47, 49 and 55; 52 is now 60 and called `60-summary-target.md`.
  The numbers in I1 to I4 are the old ones:

  | Old | New | | Old | New |
  | --- | --- | --- | --- | --- |
  | 01–07 | 01–07 | | 31–41 | 35–45 |
  | 08–10 | 09–11 | | 42 | 48 |
  | 11–13 | 13–15 | | 43–47 | 50–54 |
  | 14 | 16 | | 48–71 | 56–79 |
  | 15–29 | 18–32 | | | |
  | 30 | 34 | | | |

  Reason: one component or module a ticket, as in Q36. Overturn by merging a new one
  into its neighbour.
- **E13. The End-to-end test's files are Postbank's.** **Assumption:** its **Header
  row**, a preamble and a "Kontostand" line, the first file in Windows-1252 (A8).
  Reason: that header has umlauts itself, and of the three only this one shows both
  ends of C1. Overturn by the Sparkasse's.

### Further corrections by the human

Given on 2026-12-26, after the corrections above; none is an assumption, and each wins
as those do.

- **C9. A day or a month may have one digit.** "5.7.2026" is read as well as
  "05.07.2026", in every bank's file. Widens Q13's forms with full stops; the ISO form
  stays as it is. Tickets 08 and 10.
- **C10. The end of the table stays as in E1.** Closing lines start with "Kontostand",
  "Saldo" or "Summe", in the forms E1 lists, and blank lines at the end are ignored
  too. Confirms E1 and A2, which are no longer assumptions. Tickets 07 and 08.
- **C11. Soll and Haben are never the amount, for any bank.** Confirms E4, which is no
  longer an assumption. No ticket changes.
- **C12. "Rows in file" includes the rows marked "Umsatz vorgemerkt".** Confirms that
  part of E5, which is no longer an assumption. No ticket changes.

Given on 2026-12-27, during the build, after ticket 13; no assumption either:

- **C13. A row with a filled cell beyond the Header row's last column is an Unreadable
  row.** Empty cells there are ignored, however many: bank exports often end every row
  with a semicolon. Reason: a semicolon in an unquoted text moves the cells after it one
  column on, and a wrong amount could be read silently. Adds to Q14 and E2. Ticket 24.
- **C14. A row whose currency column holds no currency code is an Unreadable row.** The
  column is the one named "Währung" or "Waehrung"; a code is one such as EUR. Reason:
  C13 misses a shifted row whose last cell is empty, as in a Renault Bank row with the
  unquoted purpose "Rechnung; 4471", read as +4.471,00 € instead of −86,40 €. Now it
  blocks the **Import** visibly. Adds to Q14 and E2. Ticket 24.
- **Accepted limit: a shifted row with more filled cells than the Header row.** Q10
  takes the first of the rows with the most filled cells as the **Header row**, so such
  a row would be taken for it and the rows above it dropped. Accepted, because a row of
  the three banks would need all of its 17 or 18 columns filled. No ticket changes.

**Assumption:** for C14, a code is three letters, in any case and without outer spaces,
so an empty or missing cell and "€" are none. The column is found by its name in the
**Header row**, in any case and without outer spaces, as Info is in E5; a file without
one is not checked. Reason: the correction names the column and EUR only. Overturn by a
list of codes, or by accepting "€".

Given on 2026-12-27, after ticket 20; no assumption either:

- **C15. A file that starts with a byte-order mark is UTF-8.** It is read as UTF-8 with
  the mark removed, whatever encoding it would otherwise be taken for. Narrows Q9 and
  C2. Ticket 23.
- **C16. A file over 5 MB is refused, with a message that says the limit.** Reason: a
  damaged file of a much larger size can crash the parser. Adds to Q27. Tickets 22
  and 31.
- **C17. The newest row is found by its booking day, never by the file's order.** Which
  way a bank's file runs is not relied on. Replaces Q18's "the newest is the first row
  when …". Ticket 26.
- **C18. Each Unreadable row is named by its line number in the file, as an editor shows
  it,** for example "Lines 17 and 21–23", never counted from the **Header row**. The
  message reads "Check the column mapping, or the file for a stray semicolon." Replaces
  Q29's "Check the column mapping.". Tickets 22, 24, 29 and 50.
- **C19. From ticket 22 on, a ticket's Mutation run covers only the files it changes.**
  `npm run test:mutation -- --mutate "<files>"` with those of them that
  `stryker.config.js` covers (`packages/domain`, `scripts`, `gates`); their score
  together stays at or above the **Break threshold**. The full run stays with the
  feature PR and the **Daily**. Replaces the criterion of `plan.md`, Phase 6, "as after
  every domain phase below", for these tickets. Tickets 23, 24, 26, 62 and 77.

What these leave open; the points for C15 and C17 were confirmed by the human on
2026-12-27 and are no assumptions:

- **For C15.** Bytes that are no UTF-8 after the mark become "�", and the file is still
  read. Reason: "whatever encoding" leaves no second try.
- **For C16.** **Assumption:** 5 MB is 5 × 1.024 × 1.024 bytes, as KB is 1.024 bytes in
  `formatFileSize`, and a file of exactly that size is accepted. The title is Q27's
  "Couldn't read <name>", the message "This file is larger than 5 MB, the limit for an
  import." The page refuses it before reading it, and the guard in main refuses it too.
  Reason: main never relies on the page. Overturn by another text or unit.
- **For C17.** When several rows share the latest day, their own
  balances tell their order: read downwards or upwards, each row's balance is the one
  before it plus its amount. The last row in the direction that fits is the newest. When
  neither direction or both fit, or a balance among them cannot be read, there is no
  **Balance check**. Reason: a day alone cannot order the rows of one day, and a missing
  check is better than a wrong warning, whose text tells the user to correct a balance
  that is right.
- **For C18.** **Assumption:** lines count from 1 at the top of the file, the lines above
  the **Header row**, blank ones and line breaks inside quotes included. A row that spans
  several lines is named by its first. The numbers follow the message as a sentence of
  their own, consecutive ones joined, and without a thousands separator. Reason: that is
  what an editor shows. Overturn by naming all lines of such a row.
- **For A3, found in the review of ticket 32.** **Assumption:** when the first file fails,
  there is no last answer to go back to: no file is left, and the account chosen stays.
  Reason: the account was chosen on its own, and asking about a failed file again would
  only repeat its error. Overturn by going back to the first account. Ticket 34.
- **For E8, found in the RED step of ticket 33.** **Assumption:** a **Duplicate** chosen
  while the answer for another file, account or column is still missing is not taken.
  Reason: the list shown is the old one, and its place could name a row the user never
  saw. Overturn by taking the list away until the answer has arrived. Ticket 33.

## Implementation Results

- **D1. A file with only Pending rows can save an incomplete mapping (ticket 66), input
  for the refactor.** `commitImport` refuses a file with an **Unreadable row**, and that
  is its only check that the **Column mapping** fits. `planImport` takes the **Pending
  rows** out before the mapping is applied, so a file of a **New bank format** whose rows
  all read "Umsatz vorgemerkt" has no row left that could be unreadable. Its mapping,
  even one without a day or an amount column, is then saved as the **Bank profile**, and
  the bank's next file starts from it. Not fixed in this feature.
- **D2. A dependency round on 2026-12-31, before ticket 74.** The human's decision: it
  gets a section of its own in the feature pull request's description. `main` was merged
  for its four Renovate updates (pull requests 31, 34, 36 and 37), because new advisories
  had turned `npm run check:audit` red. In the lockfile js-yaml went to 4.3.3, ws to
  8.23.3 and minimatch 11 to 11.0.13, the newest fixed versions at least 14 days old.
  Four audit exceptions cover the rest: GHSA-8862-65x6-997w and GHSA-25qv-j4h4-x525 (ws)
  until 2027-01-08, GHSA-69rp-mmxg-f33g and GHSA-x3pc-7mcg-p4r2 (minimatch) until
  2027-01-15. The human approved these four only; the gate-maintenance-2 row of
  `docs/feature-checklist.md` says when each goes.
- **D3. The Balance check counts the corrections the Import adds (ticket 26, review
  of pull request 46).** Q19, and with it the PRD's `computeBalanceOn` and the
  plan's Phase 22, calculate with the stored **Balance corrections** only. The
  commit also adds those of Q20, so the preview could warn about a balance that was
  right after the **Import**: 1.480,00 € corrected to 1.500,00 € on 26 October, a
  file with +20,00 € of 20 October and −10,00 € of 28 October that states
  1.490,00 € was calculated as 1.510,00 €. Now `calculated` counts the added
  corrections too, and the commit stores the same ones. Reason: a warning must
  always mean something (user story 30), and what is stored is what was shown
  (user story 75).
- **D4. One gate file changed, in ticket 10, and a fifth audit exception (review of
  pull request 46).** Q38, and with it the PRD ("No gate file and nothing under
  `.claude/` is touched") and the plan ("Gate files the phases name: none"), say
  that no gate file is touched. `stryker.config.js` now runs Stryker's Vitest runner
  with `pool: 'forks'`, and the test in `gates/mutationTesting/` pins it (e8021df).
  Reason: the time zone test of `parseBankDay` has to set the time zone, which a
  test cannot do in a worker thread, the runner's default. The human approved the
  change of both, for ticket 10 only (that ticket's Notes).
  D2 names four audit exceptions, but `quality/audit-exceptions.json` gains five in
  this feature. The fifth, added on 2026-12-30, before the round of D2 (603eb15), is
  GHSA-p9q2-3w37-w9wr (minimatch): it goes with minimatch 11.0.25 and expires on
  2027-01-15.
- **D5. `compareSpending` is a domain module of its own (ticket 59, review of pull
  request 46).** Neither the PRD nor `plan.md` lists `import/compareSpending/`. It
  gives the Summary step's spending tile this month's spending as a negative amount,
  the distance between the two months and which way it goes. Reason: no domain
  function fitted, and money math does not belong in the component. The human
  approved it during the build (that ticket's Notes).
- **D6. Investigated on 2027-01-02: the duplicate check works.** After real imports of
  one file, some **Imports** had stored rows that were in the account already: all 106
  of the file, its first 4, and the first 35 of another file, while one in between had
  skipped all 106. The check was suspected of failing now and then. It did not fail in
  any run: not when each of these **Imports** was repeated against a copy in memory of
  what was stored before it, 300 times and in 40 new processes, with the compiled main
  process; not in the window of a second app on its own **Data folder** with invented
  rows, by "Import another file", the **Sidebar** and a restart, also right after an
  **Import** with 4, 35 or 106 **Kept duplicates**. The human then saw the preview list
  all 106 as **Duplicates**, none kept, every time. Most likely the rows were **Kept
  duplicates**: keeping them gives exactly the stored rows. That is not proven, since an
  **Import** does not store which rows were kept. What hid it: "Duplicates skipped" reads
  0 when every **Duplicate** is kept, as if the file had none. No code was at fault; D7
  makes the figure clear.
- **D7. The figures name the Duplicates found and those imported anyway (ticket 81),
  set by the human after D6.** The preview's tile reads "Duplicates", "106 found", "106
  imported anyway" in place of "Duplicates skipped" and its hint; the Summary step gains
  the line "106 duplicates found · 106 imported anyway", and the done card says the
  same. Replaces these texts of the prototype, the PRD ("PreviewStep", "ImportDoneCard",
  user story 52), `plan.md` and Q31.
- **D8. An Import without a New row is not possible (ticket 82), set by the human.**
  "Import 0 rows" is disabled. Replaces Q31's "'Import 0 rows' is allowed", and what the
  PRD and `plan.md` say about an **Import** of 0 rows. Consequence for 28: Q31 allowed it
  because it proves that an account is up to date. Now a file with nothing new leaves the
  **Last import** as it was, so 28 has to decide how such an account stops being stale.
- **D9. Nothing leads to the Uncategorised Page before 22 (ticket 83), set by the
  human.** *Review uncategorised* and the hint "Finish later from the sidebar" are
  hidden, as C7 asks for what a later feature fills: the **Page** is blank and the
  **Sidebar** has no entry for it. Replaces Q31's navigation to that **Page** and, until
  22, user stories 54 and 55 for this button. 22 brings both back from the prototype. The
  counts of uncategorised rows stay, since they are true.
