# PRD: 19 csv-import

> Source: `design-log.md` (Grill-me, 2026-12-26, Q1–Q38; Assumptions from
> write-a-prd, A1–A10). Terms in bold are defined in
> `docs/ubiquitous-language.md`.

## Problem Statement

DashCash knows the user's **Accounts**, **Categories** and **Rules**, but not one
**Transaction**. The **Balance today** stays the number the user typed, every
AccountCard says "No import yet", and the Import **Page** is a title over
nothing.

The user's bank offers a CSV, and every bank's is different: other column names,
another encoding, lines above the **Header row**, a balance column or none. Two
exports usually overlap, so storing a file twice would count money twice. And a
row that goes missing, or an amount read wrong by a factor of 100, would make
every later figure false without anyone noticing.

## Solution

Row 19 of `docs/feature-checklist.md`, built 1:1 from steps 1, 2 and 5 of
`ImportWizard.dc.html`, `ImportPage.dc.html` and `lib/store.js`:

1. **Shared helpers and base styles**, first: snackbars that hide themselves,
   three text helpers and the row of four StatTiles.
2. **Reading in the domain**: bytes to text, text to rows, a **Column mapping**,
   and days and amounts in German notation.
3. **An Import preview from the Main process**: **Migration** 5 and the
   **Channel** `import:preview`, with **Duplicates**, the **Balance check** and
   the two months the summary compares.
4. **The Import wizard**: File, Preview and Summary, on the Import **Page**.
5. **The Import itself**: `import:commit`, the done card, a **Balance today**
   that counts **Transactions**, and the AccountCard's **Last import**.
6. **One End-to-end test**, "Import a CSV", written RED in the ticket that
   completes the flow.

After this feature the user drops a bank's CSV, maps its columns once per bank,
sees what the **Import** will do, and stores it. Every new **Transaction** is
uncategorised until the Categories step (20).

## User Stories

**Choosing the account and the file**

1. As the user, I want the Import page to open with my accounts as tiles, each
   with its name and type, so that I say where the file belongs.
2. As the user, I want the first account chosen already, so that with one account
   there is nothing to pick.
3. As the user, I want the chosen tile clearly marked, so that I do not import
   into the wrong account.
4. As the user, I want to drop a CSV onto a marked area, so that I need no
   dialog.
5. As the user, I want to click the same area to choose a file, so that I can
   also browse for it.
6. As the user, I want the area to light up while I hold a file over it, so that
   I know where to let go.
7. As the user, I want the chosen file shown in the same place with its name and
   size, so that I check it is the right one and nothing jumps.
8. As the user, I want to see at once whether my bank was detected or is a **New
   bank format**, so that I know if I have to map columns.
9. As the user, I want *Replace file* and *Remove*, and to drop another CSV onto
   the slot, so that a wrong pick costs one click.
10. As the user, I want *Next* disabled until a file is read, so that I never
    reach an empty step.
11. As the user, I want "Couldn't read …" when I drop something that is no CSV,
    with the hint to download the CSV from my bank, so that I know what to do.
12. As the user, I want a file named ".csv" with no table in it refused the same
    way, so that a renamed PDF does not get through.
13. As the user, I want a file already read to stay when I drop a bad one, so
    that a slip does not undo my choice.
14. As the user, I want the error gone once a file is read well, so that no stale
    message stays.
15. As the user without any account, I want an empty Target account card and a
    disabled *Next*, so that no import can go nowhere.
16. As the user, I want nothing shown while my accounts load and "Couldn't load
    your accounts" when they cannot be read, so that I do not take a failure for
    an empty list.

**Reading any bank's file**

17. As the user, I want "Bäckerei" to keep its umlaut whatever encoding my bank
    uses, so that merchants stay recognisable.
18. As the user, I want files separated by semicolons, tabs or commas read
    without asking me, so that I need not know the difference.
19. As the user, I want lines some banks put above the table skipped, so that the
    real **Header row** is used.
20. As the user, I want quoted texts with separators and line breaks in them kept
    whole, so that a **Purpose** is not cut into columns.
21. As the user, I want dates such as "25.10.2026", "25.10.26" and "2026-10-25"
    understood, so that I need not edit the file.
22. As the user, I want amounts such as "-1.234,56", "+20,00" and "6,80 EUR"
    understood, so that German exports just work.
23. As the user, I want an amount in another notation, such as "6.80" or
    "1,234.56", reported instead of guessed, so that no sum is wrong by a factor.
24. As the user, I want totals and blank lines below the table ignored, so that a
    footer does not block me.

**Preview**

25. As the user, I want to see how many rows the file has and the period they
    cover, so that I know it is the right export.
26. As the user, I want to see how many **New rows** will be added and how many
    **Duplicates** are skipped, so that overlapping files do not worry me.
27. As the user, I want to see the total spending of the new rows in red, so that
    I notice a file that is out of proportion.
28. As the user, I want a warning when the balance my bank states differs from
    what DashCash calculates for that day, with both numbers and the difference,
    so that I find a missing file or a wrong balance.
29. As the user, I want to import in spite of that warning, so that it informs me
    and does not stop me.
30. As the user, I want no warning when the two agree or the file states no
    balance, so that a warning always means something.

**Mapping the columns**

31. As the user with a **New bank format**, I want the five fields shown with a
    column to choose for each, so that DashCash learns my bank.
32. As the user, I want well-known column names chosen already, so that I mostly
    only confirm.
33. As the user, I want the first row's value beside each choice, so that I see
    whether it is the right column.
34. As the user, I want to choose "(none)", so that a bank without a **Purpose**
    or a balance works too.
35. As the user, I want each choice to update the figures above, so that I see
    its effect at once.
36. As the user with a known bank, I want the mapping folded away under the
    profile's name, with *Show mapping* to look or correct, so that I am not
    asked twice.
37. As the user, I want "Couldn't read 3 of 25 rows" and an open mapping when rows
    cannot be read, so that I can fix the cause.
38. As the user, I want *Next* disabled while a row cannot be read, so that no
    money goes missing silently.
39. As the user, I want the mapping saved with the **Import** and used for the
    bank's next file, so that it is a one-time task.
40. As the user, I want a corrected mapping of a known bank saved too, so that a
    changed export is learnt.

**Summary**

41. As the user, I want this month's spending and income beside last month's, new
    rows included, so that I see where I stand before I store anything.
42. As the user, I want to read how much less or more I spent, so that I need not
    subtract.
43. As the user, I want to see how many rows will stay uncategorised, marked as a
    warning when there are any, so that I know what is left to do.
44. As the user, I want to see that no rules, recurring items or transfers will
    be saved yet, so that the summary is true.
45. As the user, I want the target account named once more, so that I catch a
    mistake before it is stored.

**Moving through the wizard**

46. As the user, I want the steps on top with the finished ones ticked and
    clickable, so that I go back where I need to.
47. As the user, I want *Back* and a next button that names the next step, so that
    I know where a click leads.
48. As the user, I want "Step 2 of 3", so that I know how much is left.
49. As the user, I want my file, account and mapping kept when I go back and
    forth, so that looking again costs nothing.
50. As the user, I want the last button to say "Import 20 rows", or "Import 1
    row", so that I know exactly what happens.

**Importing**

51. As the user, I want the button to store every **New row** or none at all, so
    that my history is never half there.
52. As the user, I want a done card with the number of rows and the account, how
    many are uncategorised and how many duplicates were skipped, so that I trust
    the result.
53. As the user, I want a success snackbar that leaves by itself, so that I see
    it worked even from another page.
54. As the user, I want *Go to dashboard*, *Review uncategorised* and *Import
    another file*, so that I go on from there.
55. As the user, I want *Review uncategorised* only when there is something to
    review, so that the button is never pointless.
56. As the user, I want "Couldn't import the file" and my step as I left it when
    storing fails, so that I can try again.
57. As the user, I want a second press while an **Import** is being stored to do
    nothing, so that nothing is stored twice.
58. As the user, I want to import a file with only **Duplicates**, so that the
    account counts as up to date.
59. As the user, I want the done card even when the accounts cannot be read again
    afterwards, so that a stored **Import** never looks lost.

**Duplicates**

60. As the user, I want a row skipped when the same day, amount, merchant and
    purpose are stored in this account, so that overlapping exports are safe.
61. As the user, I want two equal coffees on one day in one file both kept, so
    that real payments are not dropped.
62. As the user, I want one of two such coffees added when one is stored already,
    so that the count comes out right.
63. As the user, I want two purchases that differ only in their order number kept
    apart, so that neither is taken for the other.
64. As the user, I want the same row imported into another account to be new
    there, so that accounts do not affect each other.

**Balances after an import**

65. As the user, I want transactions after the **Anchor day** to change my
    **Balance today**, so that the card follows the bank.
66. As the user, I want older transactions to leave it as it is, so that history
    does not move a balance I typed.
67. As the user who corrected a balance, I want a later file with rows from before
    the correction to leave the corrected balance alone, so that nothing counts
    twice.
68. As the user with a mortgage, I want a payment to lower my **Restschuld**, so
    that the debt goes the right way.
69. As the user, I want each AccountCard to say "today", "yesterday" or "3 days
    ago" for its **Last import**, and "No import yet" until there is one, so that
    I know how fresh the balance is.

**Keeping the data**

70. As the user, I want my **Transactions**, my **Imports** and my **Bank
    profiles** to survive a restart, so that I map a bank once.
71. As an existing user, I want the new tables added when I start the new version,
    with everything I have unchanged, so that updating costs me nothing.
72. As the user, I want an **Account** I delete to take its **Imports** and
    **Transactions** with it, so that nothing is left behind.
73. As the user, I want merchants and purposes stored as my bank wrote them, so
    that nothing is lost by tidying.

**Developers and later features**

74. As a developer of the Categories (20) and Recurring & transfers (21) steps, I
    want the steps in one list, so that the Stepper, the numbers and the labels
    follow by themselves.
75. As a developer, I want one place in main that works out an **Import** for the
    preview and the commit, so that what is stored is what was shown.
76. As a developer, I want one sample preview and one sample file for the
    **Stories**, so that every wizard story shows the prototype's numbers.
77. As the maintainer, I want every ticket small enough for one issue-loop step,
    so that no step runs over its 100k-token budget as 12 of 35 did in 16.
78. As the maintainer, I want every RED step to run Prettier, ESLint, the
    typecheck, `lint:deps` and the full story suite before its commit, so that a
    side effect is found before the build.

## Implementation Decisions

**Scope of a ticket** (Background, decided by the human; Q35–Q38, A10)

These bind the plan and the tickets:

- **One component per ticket**, and shared helpers and base styles first.
- **As small as in 16**, where still 12 of the 35 test-writing steps went over
  the 100k-token budget. A ticket writes the tests of only one of these: one
  domain module; the **Migration**; one db module with its **Channel**; one
  **Contract** guard with its types; one helper or hook; or one state group of
  one component. A plan step that holds two of them becomes two tickets.
- **A ticket names what to read**: the existing tests and **Stories** it extends
  or updates, and one existing test to follow. The largest are over 1.000 lines
  (the **Contract**'s and `startApp`'s tests, the App's and AccountList's
  **Stories**), so a step reads only the named parts.
- **RED checks.** Every ticket says: before the RED commit,
  `node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
  <files>`, `npm run typecheck`, `npm run lint:deps` and the full story suite
  `npm run test:stories` run on the RED state. The only findings allowed are
  those caused by a module, export, prop, field or **Channel** the ticket is
  still to build. In the story suite only the ticket's own new **Stories** may
  fail, and those that cannot load because of such an import. Every other finding
  is fixed before the commit; the RED report lists the ones left.
- No gate file and nothing under `.claude/` is touched.

**Shared helpers and base styles** (Q35)

- `useSnackbars`: `notify` takes an optional `autoHide` in milliseconds, after
  which that snackbar, and only that one, is dismissed. A snackbar that replaced
  it under the same key keeps its own time. Without `autoHide` nothing changes.
- `readIsoDay(text)`: 'YYYY-MM-DD' as a day at local midnight, the reverse of
  `formatIsoDay`.
- `formatMonthName(day)`: the full English month, "September". The short form
  "Oct" comes from the list `formatDay` already has, not from a second one.
- `formatFileSize(bytes)`: KB of 1.024 bytes with one decimal, German: "8,4 KB".
- **StatTile row**, a base style: four equal columns that may shrink, gap
  `--space-6`. Steps 2 and 5 use it.

**Domain: reading a file** (Q9–Q14, A1, A2)

- **`decodeCsv(content)`**: UTF-8, else Windows-1252 when the bytes are not valid
  UTF-8; without a byte-order mark.
- **`parseCsv(text)`**: the **Header row** and the rows below it, or nothing when
  the text is no CSV. Quoted cells, doubled quotes, line breaks in quotes, LF and
  CRLF. The delimiter is the first of semicolon, tab and comma that gives some
  row three filled cells; the **Header row** is the first of the rows with the
  most filled cells. A row without a filled cell is dropped (A2). No such row, or
  no row below it: no CSV.
- **`ColumnMapping`**: the five fields date, amount, merchant, purpose and
  balance, each the place of a column or none. Date, amount and merchant are
  needed.
- **`guessMapping(columns)`**: finds the names of store.js's four profiles, in
  any case and in the order the design log lists them; none otherwise.
- **`parseBankDay(text)`**: "25.10.2026", "25.10.26" (20xx) and "2026-10-25", as
  'YYYY-MM-DD', real calendar days only; else nothing.
- **`parseBankAmount(text)`**: **Cents** through `parseEuros`, also with a
  leading plus, "€" or "EUR". Full stops only between groups of three digits, and
  at most two decimals; anything else cannot be read (A1).
- **`readImportRows(rows, mapping)`**: the readable rows (day, **Cents**,
  **Merchant**, **Purpose**, and the text of the balance cell) and the number of
  **Unreadable rows**. A missing cell reads as empty, and an empty merchant is no
  error. A row where neither the day nor the amount reads is left out. When no
  row reads, or a needed field has no column, every row is unreadable.

**Domain: planning an import** (Q15–Q21, A6)

- **`findDuplicates`**: splits the readable rows into **Duplicates** and **New
  rows** against the account's stored **Transactions**. Equal means the same day,
  **Cents**, **Normalised merchant** and **Purpose** with its spaces collapsed.
  Each stored one matches one row, so equal rows are counted.
- **`findStatedBalance`**: the balance cell of the newest row, for that row's day.
  The newest is the first row when its day is the last row's or later, else the
  last. None without a balance column or with a cell that cannot be read.
- **`sumMonths`**: spending and income, both as positive sums, of the month of
  **Today** and the one before, over stored **Transactions** and **New rows**
  together, by the signs of the bank.
- **`computeBalanceToday`** gains the **Account type**, the **Anchor day** and the
  **Transactions**: **Anchor** plus **Balance corrections** plus **Transactions**
  after the **Anchor day**. **`computeBalanceOn(day, …)`** follows the two formulas
  of Q19. Both subtract the **Transactions** of a mortgage. The **Anchor** holds
  at the end of its day.
- **`computeImportCorrections`**: for **New rows** after the **Anchor day** and
  not after a **Balance correction**, one correction per day of the first
  correction not before them, of the opposite of what these rows do to the
  balance; so for a mortgage with the rows' own sign. None when that is 0.
- **`describeImportAge(lastImport, today)`**: "today", "yesterday" or "3 days
  ago". A day after **Today** reads "today" (A6).

**Schema** (Q22)

- **Migration** 5, `create the import tables`: `bank_profiles` (id, name, the
  **Header row** as JSON and unique, the mapping as JSON), `imports` (id, account,
  file name, day) and `transactions` (id, account, import, day, cents, merchant,
  purpose) with an index on account and day. Deleting an **Account** deletes its
  **Imports** and **Transactions**; a deleted import would leave its
  **Transactions**. No profile is stored in a fresh **Database**.

**Contract** (Q7)

- `ImportFile`, `ImportRequest`, `ImportCommit`, `MonthTotals` and
  `ImportPreview` as the design log gives them. `import:preview` answers an
  `ImportPreview`, or `null` when the content is no CSV; `import:commit` answers
  `undefined`.
- One guard per request, in the manner of the existing ones: a string
  `accountId`, a file with a name that is not empty and bytes, a mapping whose
  five fields are each a whole number from 0 or `null`, and **Today** as a
  calendar day. The mapping itself may be `null` in a preview, never in a commit.
- `Account` gains `lastImport`, the day of its newest **Import** or `null`.

**Main process** (Q6, Q8, Q21, Q22, Q28, Q32)

- **`planImport`** is the one deep module: it takes a checked request, reads the
  account, its **Transactions** and the matching **Bank profile**, and returns the
  plan both db modules below use. Without a mapping it takes the profile's, or a
  guess for a **New bank format**. An unknown account and a malformed stored value
  throw.
- **`previewImport`** answers the plan as an `ImportPreview` and writes nothing.
- **`commitImport`** plans again and stores in one database transaction: the
  **Bank profile** (new, named after the target account, or the changed mapping
  of a known one, its name kept), the **Import** with its file name and **Today**,
  the **New rows** with the merchant and purpose as the bank wrote them, and the
  corrections. It throws and stores nothing for a request that fails its guard, an
  unknown account, content that is no CSV, and an **Unreadable row**. No **New
  row** is no reason to refuse.
- **`listAccounts`** counts the **Transactions** and reads the **Last import**.
  **`updateAccount`** stores a new type before it computes its correction.
- Both handlers are registered in `startApp`.
- The bytes cross the **Bridge** as they are; no permission, no Node import in
  the **Renderer** and no CSP change is needed.

**Renderer data** (Q6, Q26–Q28, Q31, A3–A5)

- **`useImportPreview`** holds the choice (account, file, mapping) and the last
  answer. It reads the file's bytes, asks for a preview on every change of the
  choice once there is a file, and says whether the answer belongs to the current
  choice. Only the newest request counts; *Remove* and *Import another file* drop
  one still on its way. A new file starts with no mapping of its own; a change of
  the account keeps the one the user chose (A4).
- A failed preview leaves the last answered choice in force: the file, the
  account and the mapping go back to it (A3).
- A name that does not end in ".csv", in any case, and an answer `null` show the
  prototype's error snackbar, title and message verbatim. Any other failure, also
  of reading the bytes, shows its title alone. Both use the key `import-error`,
  and a file read well removes it.
- The calls through the **Bridge** stay in the import feature's `api/`.
- The accounts feature exports `useAccounts`, which gains `reReadAccounts`. It
  never rejects.

**Renderer components**, in the import feature (Q4, Q23–Q31, A4, A5, A7)

- **ImportWizard**: `onNavigate`. The Stepper, the step and the footer, one below
  the other, gap `--space-6`. The step names "File", "Preview" and "Summary" are
  one list that also gives "Step n of 3" and the label of the next button. The
  footer has a hairline above it, *Back* (secondary, `arrowLeft`, from step 2 on),
  the faint step line and the primary button: the next step's name with
  `arrowRight`, last "Import 20 rows" with `check`. It is disabled without a file,
  while the answer for the current choice is missing, and with an **Unreadable
  row**. The wizard shows nothing while the accounts load, and only the inline
  error Snackbar "Couldn't load your accounts" when their read failed.
- **FileStep**: the two cards side by side, 5 to 7, equally high.
  - **TargetAccountCard**: "Step 1", "Target account"; one tile per account in
    list order with its round mark, name and type label, `aria-pressed`, a hover
    ground, and the accent ground, border and mark when chosen. Empty without
    accounts.
  - **FileCard**: "Step 1", "CSV file"; the dashed drop zone, which is a button,
    or the slot with the file, both filling the card and at least 190 px high.
    The slot shows the `file` icon, name, "8,4 KB · header row read", the Tag
    "<name> detected" (accent, `check`) or "New bank format" (warning, `info`),
    *Replace file* and *Remove*. Both take a drop and the accent tint while a file
    is over them. The first of several files counts; a drop without a file does
    nothing. Both ways to choose open one hidden file input for ".csv" files (A5).
- **PreviewStep**: the four StatTiles "Rows in file" (with the period), "New
  rows", "Duplicates skipped" and "Total spending"; then what applies of the two
  below; then the mapping.
  - **BalanceCheckNotice**: only when stated and calculated differ. The warning
    border, tint and `alert` icon, "Balance check: difference of −1,50 €" (stated
    less calculated) and the prototype's sentence with both balances and the day.
  - With an **Unreadable row**: the inline error Snackbar "Couldn't read 3 of 25
    rows" with "Check the column mapping."
  - **ColumnMappingCard**: "Column mapping"; "Map the columns once for this bank"
    with the table open, or "Saved profile · <name>" with the prototype's line and
    *Show mapping*. Once shown, it stays open until *Import another file* (A4); an
    **Unreadable row** opens it too. The table on the base styles: "DashCash
    field", "CSV column" (280 px, sm Selects named by their field, every named
    column and "(none)") and "First row" (muted, the cell as the file has it,
    empty for "(none)").
- **SummaryStep**: the four StatTiles "Spending · Oct to date", "Income · Oct to
  date", "Rules to save" and "Left uncategorised" (warning above 0); then two
  cards, 7 to 5, aligned at the top: "Rules that will be saved" and "Recurring and
  transfers". Until 20 and 21 the counts are the true 0, every **New row** is
  uncategorised, and the hint reads "… less", or "… more" when this month's
  spending is above the last.
- **ImportDoneCard**: "Import complete", "Imported 20 rows into Sparkasse Giro",
  the check in its accent square, the sentence with the uncategorised rows and
  the duplicates, or "Every row is categorised." without a **New row**, and the
  three buttons; *Review uncategorised* only with an uncategorised row.
- *Import* goes through `useSettleWrite` with the key `import-commit` and the
  title "Couldn't import the file", and sends the mapping of the answered preview.
  A success re-reads the accounts, shows the done card and the success snackbar
  for 6 s ("Imported 20 rows into Sparkasse Giro", "20 rows left uncategorised."),
  the snackbar also when the user has left the page. The done card comes from the
  import that was sent and is shown whatever the re-read of the accounts gives
  (A7). *Import another file* starts afresh with the first account.
- **ImportPage** takes `onNavigate`, keeps its title and subtitle and shows the
  wizard. The App passes its navigation. The wizard's state ends when the user
  leaves the page.
- **AccountCard**: the Last import row reads `describeImportAge` in the text
  colour, or "No import yet" as today. **Today** comes from `useToday`.
- Singular forms where a count is 1 ("Import 1 row", "1 row is left
  uncategorised.", "1 duplicate was skipped."); every count through
  `formatCount`. All other copy is verbatim from the prototype.
- Every colour, size and spacing is a **Token**; an existing one is used before a
  new one is added. An attribute no one sees is added only where the
  **Accessibility check** asks for it. A prototype rule that changes nothing
  visible is left out and listed in its ticket's Notes.

## Testing Decisions

- A good test asserts what a caller or the user sees: a returned value, what the
  **Database** holds, the requests the **Fake bridge** recorded, a text, a colour,
  a position, an accessible name, a disabled button. It never asserts internals or
  a computed CSS keyword the browser may rename.
- **Domain** (Vitest, mutated by **Mutation testing**):
  - `decodeCsv`: UTF-8, a byte-order mark, Windows-1252 with umlauts and "€";
  - `parseCsv`: each delimiter, quotes, doubled quotes, line breaks in quotes,
    LF and CRLF, lines above the header, a trailing delimiter, blank lines, no
    CSV, a header alone;
  - `guessMapping`: the four profiles, any case, an unknown header;
  - `parseBankDay` and `parseBankAmount`: each form, days that do not exist,
    signs, "€" and "EUR", grouping, and the notations that must not be read
    ("6.80", "1,234.56", "1.23,00", three decimals, an empty text);
  - `readImportRows`: readable, unreadable and left-out rows, short rows, needed
    and optional fields without a column, no readable row;
  - `findDuplicates`: each of the four parts differing alone, one stored and two
    in the file, two stored and one in the file, a digit in the purpose, spaces;
  - `findStatedBalance`: newest first, newest last, one day only, no column, an
    unreadable cell;
  - `sumMonths`: both months, January with December, empty months, both signs;
  - the balance functions: before, on and after the **Anchor day**, corrections, a
    mortgage, and no **Transactions**, where they give what they give today;
  - `computeImportCorrections`: the example of Q20, two corrections, rows on a
    correction's own day, up to the **Anchor day** and after the last correction,
    a sum of 0, a mortgage; and that the **Balance today** stays the one entered;
  - `describeImportAge`: 0, 1 and 2 days, over the end of a month, a later day.
- **Contract** (Vitest): the **Channel** list gains each **Channel**; each guard
  accepts a valid request and rejects each failure named above.
- **Main** (Vitest, in-memory `node:sqlite`): **Migration** 5 creates the empty
  tables and migrates a version-4 **Database** with its data kept; the preview of
  a new and a known bank, with and without a mapping, a content that is no CSV, an
  unknown account, and that it writes nothing; the commit's rows, import, profile
  and corrections, each refusal leaving the **Database** unchanged, a file with
  only **Duplicates**, and a second import of the same file; `listAccounts` with
  **Transactions** and a **Last import**; `updateAccount` with **Transactions**
  and a change to a mortgage; `deleteAccount` removing imports and
  **Transactions**; `startApp`'s handler wiring.
- **Renderer units** (Vitest): the three text helpers and the `api/` calls against
  a stubbed bridge.
- **Story tests** (Storybook, `play`, **Accessibility check**):
  - `useSnackbars`: hidden after its time, kept without one, a replaced one, only
    itself;
  - the StatTile row;
  - the fake import helper and `useImportPreview`: each change of the choice, two
    quick changes, a failed preview after a good one, a pending answer dropped;
  - each component's states: TargetAccountCard (chosen, other, none, hover,
    focus); FileCard (empty, file over it, detected, new format, replace, remove,
    each refusal, several files, no file, choosing by keyboard); PreviewStep;
    BalanceCheckNotice (shown, equal, absent); ColumnMappingCard (open, folded,
    shown, "(none)", two columns of one name); unreadable rows; SummaryStep (less,
    more, 1 row, 0 rows); ImportDoneCard (many, 1, 0, each button);
  - ImportWizard: loading, failed, no account, forward, back, a click on a done
    step, each reason for a disabled button, the import with its re-read, its
    failure and retry, a second press, leaving the page before it ends, a failed
    re-read, starting again;
  - AccountCard with a **Last import** today, yesterday and 3 days ago, and
    without one; ImportPage; the App with the wizard on its page.
- The fake import helper holds store.js's `importSample` as a preview, a sample
  file and the answers of both **Channels**; `installFakeAccounts` takes them
  through its `handlers`. `SAMPLE_ACCOUNTS` have no **Last import**, so existing
  **Stories** keep "No import yet" (A9).
- The **Stories** of modules in `styles/` and `hooks/` import nothing from the
  **Layers** above tokens, which `lint:deps` enforces.
- Hover is checked by reading the `:hover` rule, focus driven with
  `userEvent.tab()`, resting colours read inside a container with
  `pointer-events: none`, a Select's option chosen by its element (`CLAUDE.md`,
  `docs/conventions.md`).
- **End-to-end test** (Playwright), the feature's one main **User flow**, RED in
  the ticket that completes it: "Import a CSV". Create an account, import an
  invented CSV from `fixtures/`, see the done card; after a relaunch import an
  overlapping one, whose profile is detected and whose duplicates are skipped. The
  first file is sent as Windows-1252, and its first row shows an umlaut (A8). No
  assertion reads a date of the real clock.
- Every new assertion is shown failing without its change before it is kept;
  every prop and every style rule has a **Story** that fails without it
  (`CLAUDE.md`, Tests).
- Deterministic: **Today** is 26 Oct 2026, invented data only (store.js's
  samples), no network, no order dependence.
- The issue-loop's agents write both the code and its tests, in its RED and GREEN
  steps (`CLAUDE.md`, Tests).
- Prior art: the tests of `parseEuros`, `normaliseMerchant` and
  `findMatchingRule` (domain); of the rules' guards, **Migration** 4,
  `createRule`, `mergeCategory`, `listAccounts`, `updateAccount` and `startApp`
  (main); the **Stories** of `useSnackbars`, `useSettleWrite`, `useStoredList`,
  the table base styles, `fakeCategories`, AccountCard, AccountList, RuleList and
  the App; the **End-to-end tests** "Create an account" and "Edit a rule" with
  their helpers.

## Out of Scope

- The Categories step, applying **Rules**, saving rules, the built-in cash rule,
  and **Hits** and category counts above 0 (20).
- The Recurring & transfers step (21); the **Sidebar** counter and the list of
  uncategorised rows (22).
- Keeping, listing, downloading or deleting the original files, and undoing an
  **Import** (23).
- **Imported history** on the card's Sparkline and any projection (24).
- The stale colour, the reminder snackbar and its limits, and the *Import* links
  that preselect an account; so the wizard has no `initialAccount` and no
  `initialStep` (24, 28).
- Listing and deleting **Bank profiles** (31); renaming one; shipping known banks.
- Amounts with a decimal point, a trailing sign, or debit and credit in two
  columns; several files at once; a progress display.
- The three additions to the gate-maintenance-2 row of
  `docs/feature-checklist.md`, which are the pipeline session's.

## Further Notes

- *Review uncategorised* leads to a **Page** that is empty until 22 (Q31).
- "Rules to save" 0, "0 payees" and "0 transfers" are the true counts until 20 and
  21, not placeholders (Q30).
- Until the tickets that wire them land, the wizard's last button does nothing.
- A payment on a mortgage counts as income in its summary, since the months follow
  the bank's signs (Q17, Q21). 21 will link it as a transfer.
- An export with a **Header row** and no row below it is refused as no CSV (Q10).
- Tickets that change the code behind a **User flow**, the balance functions,
  `listAccounts`, `updateAccount` and the App included, finish with
  `npm run verify:full`.
- The feature PR's description lists the design log's assumptions under
  "Assumptions" (`docs/conventions.md`).
