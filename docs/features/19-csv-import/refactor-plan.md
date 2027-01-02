# 19 csv-import: refactor plan

## Problem Statement

The import feature is merged: the reading of a bank's CSV in the domain, the
`import:` **Channels** from the **Contract** through `main/db/` to the **Import
wizard**, and one **End-to-end test**. Using it with real files, and reading it
against `CLAUDE.md`, `docs/conventions.md`, `docs/ubiquitous-language.md` and the
prototype, shows:

- **The file goes into the wrong account without a word.** The wizard starts with
  the first account, so an **Import** silently targets the oldest one, and the
  Preview step never names it.
- **A balance corrected on the first day does not count for earlier days.** The
  calculation of an earlier day ignores every **Balance correction**, also one
  made on the **Anchor day**, which only puts the entered balance right.
- **The Balance check reports differences it cannot know.** For a day before the
  **Anchor day** it takes back the stored **Transactions**, also when whole weeks
  in between were never imported.
- **The checkbox moves.** Unchecked it sits about 2 px above the middle of its
  row, checked about 0,6 px.
- **An incomplete Column mapping can be saved.** The design log's D1.
- **Copies.** The step column's style stands twice; the found and kept
  **Duplicates** are counted in three places; the comparison "any case, without
  outer spaces" stands in three domain modules; the reader of all tables stands in
  three test files of main, the font loading check in three stories files.
- **One job in two places.** The search for a file's **Bank profile** is buried in
  the planning of an **Import**, and the first and last day of the rows are worked
  out in main although that is a rule of the domain.
- **No drift in layers, filing or money.** Every module sits in its **Layer** and
  folder, `node:sqlite` stays in `main/db/`, and the money math is in the domain.

## Solution

1. **Account choice** (01 to 13): a file is read before an account is known, and a
   known bank selects the account of its last **Import**. Only a single account is
   preselected. The Preview step names the target.
2. **Edit on the Anchor day** (14): it counts for earlier days too.
3. **Balance check before the Anchor day** (15 to 18): it compares only when the
   imported days join up, and otherwise says that it can't.
4. **Checkbox** (19): centred in both states.
5. **Bank profile** (20), **notes** (21).
6. **The refactor itself** (22 to 26): one copy of what stands twice or more.

## Commits

Each **Refactor step** is one `refactor:` commit with the step's number and
description. Run `npm run verify` before committing; every step leaves it green.
Steps 11, 13 and 18 change a **User flow** and run `npm run verify:full` instead,
which includes it. Steps 14, 15, 23 and 24 change `packages/domain` and add a
**Mutation run** over the modules they touch:
`npm run test:mutation -- --mutate "<files>"`, at or above the **Break threshold**.

**Beyond a pure refactor: 02 to 11 and 13 to 21** (21 changes only docs). The human
decided them on 2027-01-02; the pull request names them. Pure: 01, 12 and 22 to 26.

- [x] 01 read a file and its bank in one module
- [x] 02 add the last account to bank profiles
- [x] 03 set the last account with every import
- [x] 04 add the request to detect a file's bank
- [x] 05 detect a file's bank without an account
- [x] 06 answer import:detect in the main process
- [x] 07 answer import:detect in the fake import
- [x] 08 let the file card be disabled
- [ ] 09 let the file step have no chosen account
- [ ] 10 take the account from the file in the hook
- [ ] 11 preselect an account only when it is clear
- [ ] 12 share the column and line of the steps
- [ ] 13 name the target account in the preview
- [ ] 14 count a first day edit for earlier days
- [ ] 15 tell whether day ranges join up
- [ ] 16 store the first and last day of an import
- [ ] 17 say when a balance can't be compared
- [ ] 18 compare early balances only when covered
- [ ] 19 centre the checkbox in both states
- [ ] 20 save no incomplete mapping of a new bank
- [ ] 21 note what 22, 28 and the audit need
- [ ] 22 share the reader of all tables in tests
- [ ] 23 normalise a bank's labels in one module
- [ ] 24 find the period of the rows in the domain
- [ ] 25 count the kept duplicates in one place
- [ ] 26 share the font loading check in stories

### What each step does

**Failing test first.** A step that changes behaviour writes its test, sees it fail
for the right reason, then changes the code, all in its one commit.

**Proof.** An assertion that is new without a change of behaviour, or that moves
into a helper, is seen to fail once without what it covers: change the code
temporarily, watch it fail, restore it, and check that `git status --porcelain`
shows only the step's own files. An assertion that passes either way is dropped.

**Existing assertions.** Each step names those that change, and to what. Every other
one stays as it is. If another one turns red, or the code does not do what the step
says, the step stops and reports. "Arrangement" means what a **Story** does before
it checks; "assertions unchanged" means the same checks with the same values.

**Design log and glossary.** Entries go to the end of the Implementation Results of
`design-log.md`, which ends at D9; nothing above is changed. A new term goes into
`docs/ubiquitous-language.md` in the step that first uses it in code.

#### Point 1: account choice

**01 read a file and its bank in one module.** Create `main/db/readImportFile/`.
From the **Database** and a file's bytes it decodes, parses and finds the **Bank
profile** whose **Header row** is the file's; it gives the table and the profile (id,
name and mapping, or null), or null for no CSV. `readBankProfiles` moves into it.
`planImport` calls it after it has read the account and its corrections, so the
order of refusals stays. Its test covers a known bank, a **New bank format**, no CSV
and a malformed stored profile, also another bank's. Assertions unchanged.
Proof: temporarily compare only the first column; the new test fails.

**02 add the last account to bank profiles.** **Migration** 6, `add the last account
to bank profiles`: a nullable `last_account_id` on `bank_profiles`, referencing
`accounts(id)` with `ON DELETE SET NULL`. Stored profiles have none. Migration 5 is
not edited. Change in `migrations.test.ts`, and nowhere else: the list of versions
and names gains 6; `expectVersion5` and the titles "to version 5" say 6;
`BANK_PROFILES_COLUMNS` gains the column; the foreign keys of `bank_profiles`, now
`[]`, gain this one. New tests: a version 5 database keeps its profiles, each
without a last account; deleting the account clears the reference and keeps the
profile. Glossary, **Bank profile**: it also holds the **Account** of its last
**Import**, until that is deleted.

**03 set the last account with every import.** `commitImport` sets it to the
request's account for a new and for a known profile, also when the mapping stays the
same. The name keeps being that of the first account. New tests: new profile; known
profile with the same and with another mapping; a second **Import** into another
account; a failed **Import** leaves it. Add a reader of its own to
`test-support/importRows`; `readStoredBankProfiles` names its columns and stays, so
the existing tests stay as they are.

**04 add the request to detect a file's bank.** In the **Contract**:
`ImportDetectionRequest`, `{ file: ImportFile }`; `ImportDetection`,
`{ profileName: string | null; accountId: string | null }`; the guard
`isImportDetectionRequest`, built on the file check the import guards share, with
tests like those of `isImportRequest` for the file. No **Channel** yet.
`ImportRequest`, `ImportCommit` and `ImportPreview` stay. Glossary: **Bank
detection**, reading a CSV's **Header row** to find its **Bank profile** and the
**Account** of that profile's last **Import**, before an **Account** is known.

**05 detect a file's bank without an account.** `readImportFile` also gives the
profile's last account, beside the profile and never inside it: `planImport.test.ts`
pins that `plan.profile` holds nothing but id, name and mapping. Create
`main/db/detectImport/`: it refuses a request that fails the guard, answers null for
no CSV, and otherwise the profile's name and last account, each null when there is
none. It writes nothing. Tests: known bank; known bank without a last account;
deleted account; **New bank format**; no CSV; malformed request.

**06 answer import:detect in the main process.** Add the **Channel**
`import:detect` before `import:preview`: request `ImportDetectionRequest`, response
`ImportDetection | null`. Register its handler in `startApp` like that of
`import:preview`. Change exactly these lists: the **Channels** and the title of that
test in `channels.test.ts`, with a type check like the two beside it; the handlers
in `registerIpcHandlers.test.ts`; the list of handlers in `startApp.test.ts`; the
comments there and in `startApp.ts` that name the **Channels**. New test in
`startApp.test.ts`: the **Channel** answers for a stored profile, and rejects a
malformed request.

**07 answer import:detect in the fake import.** `answerImport` gets a second
parameter, the account the file selects, default null, and a handler of
`import:detect` that answers with it and the preview's `profileName`; null for the
preview null. Its **Stories** prove the three answers. Assertions unchanged.

**08 let the file card be disabled.** `FileCard` gets `disabled?: boolean`. Then the
zone's button and the hidden input are disabled, and the zone has no drag handlers:
the browser still sends drag events to a disabled button. (Main refuses the
navigation a dropped file then asks for.) No style is added; `GlobalStyle` gives
every disabled button its cursor. Change: `ListedProps` in `FileCard.stories.tsx`
gains the prop. New **Story**: the zone is disabled, looks as at rest, and neither a
click, a drop nor a file in the input reports anything; dragging over it shows no
tint.

**09 let the file step have no chosen account.** `accountId` of `TargetAccountCard`
and `FileStep` becomes `string | null`; null marks no tile. `FileStep` disables the
`FileCard` while there is no account. Change: the type of `accountId` in
`ListedProps` of both stories files; the **Story** `NoAccountFileChosen` of the
wizard, which expects a preview for the account `''`, becomes: the zone is disabled,
a dropped file sends nothing and shows no snackbar. `NoAccount`, `NoAccounts` and
`NoAccountsHeight` stay. New **Stories**: five accounts and none marked, with the
zone enabled. The wizard still passes the first account, so nothing else changes for
the user.

**10 take the account from the file in the hook.** `useImportPreview`, with
`api/detectImport/` beside `api/previewImport/`:

- The parameter becomes `startAccountId: string | null`: the only account, or null.
  `accountId` in its answer becomes `string | null`. It also gives `profileName`.
- With a picked or a start account a file is asked about as today, by one
  `import:preview` and no `import:detect`.
- Otherwise the file is sent to `import:detect`. With an account in the answer,
  `import:preview` follows for that account, and file, account and preview show
  together when it has answered. Without one, the file and its `profileName` show,
  without a preview, and `isCurrent` is false.
- Picking an account then asks for the preview. A picked account is never changed by
  a file, also when the user clicks the tile a file had selected.
- An account a file selected stays for another mapping or choice of **Duplicates** of
  that file, is worked out again for another file, and goes with *Remove* and with a
  fresh start. A picked account stays with *Remove*, as today.
- The answer null, a failure, an old answer and an unmounted hook are treated for
  `import:detect` exactly as for `import:preview`, going back included.

The existing **Stories** of the hook all start with an account, or with `''`, and stay
as they are. New **Stories** start with null and cover each line above. The wizard
passes what it passes today; where the types now allow null, it has no target.

**11 preselect an account only when it is clear.** `ImportWizard` passes the id of
the only account, or null, and takes `profileName` from the hook. The rule of its
button stays: disabled until a preview answers the newest choice. Changes in
`ImportWizard.stories.tsx`:

- `SampleAccounts` and `startAnother` expect no chosen tile instead of "Postbank
  Giro", and the file step's reference for it has `accountId` null. `startAnother`
  therefore compares with that reference, not through `expectNoFile`.
- Arrangement only: `openPreview` first clicks the tile of its account, and
  `FileChosen`, `KnownBank`, `AnswerPending`, `FileRemoved` and `PdfDropped` first
  click "Postbank Giro". Their assertions stay.

Arrangement only, a click on the first tile before the file: `chooseSampleFile` in
`App.stories.tsx` (used by `ImportPageForgetsFile`, `ImportFailsAfterLeaving`,
`ImportAnswersNullAfterLeaving` and `DoneCardToDashboard`) and `PageReported` in
`ImportPage.stories.tsx`.

New **Stories**: one account is chosen at once; a known bank's file selects the
account of its last **Import** and enables the button; an unknown bank's file selects
none, shows its Tag, and the button is enabled only after a pick; a picked account
stays with a file of another account's bank; a replaced file selects its own account.
`e2e/import-csv.spec.ts` has one account and stays unchanged. Design log, D10: the
account choice, as a deviation from PRD user story 2 and its "starts afresh with the
first account", from Q25, I4 and the prototype, with the **Channel** of 04 to 06.

**12 share the column and line of the steps.** `Stack` stands in the styles of
`PreviewStep` and of `SummaryStep`; `TargetLine` in the latter. Move both to one
style module in the feature, `stepStyles/stepStyles.ts`, and delete
`PreviewStep.styles.ts` and `SummaryStep.styles.ts`. Assertions unchanged. Proof:
temporarily remove the gap, then the colour; **Stories** of the steps fail.

**13 name the target account in the preview.** `PreviewStep` gets `accountName:
string` and shows `Target: <name>` with the shared line, right below the tiles and
above every notice; the wizard passes the target's name as it does to the Summary
step. Changes in `PreviewStep.stories.tsx`: `ListedProps` gains the prop; `Order`,
`NothingToWarnOf`, `PendingRowsOrder` and `UnreadableRowsOrder` expect the line as
the second part, after the tiles; a check that lists every text of the step gains
this one. In `ImportWizard.stories.tsx` the three `PreviewStep` references get the
name "Postbank Giro", and `expectPreviewKept`, which uses the other account, compares
with a reference of its own that names that account. New **Stories**: the line's
text, size and resting colour; a long name wraps inside a narrow step. Design log,
D11: the line, as an addition to the prototype's step.

#### Point 2: an edit on the Anchor day

**14 count a first day edit for earlier days.** In `computeBalanceOn`, a day before
the **Anchor day** starts from the **Anchor** plus the corrections dated on the
**Anchor day**; those of later days still do not count. Changes in
`computeBalanceOn.test.ts`:

- "leaves a correction … out" loses its case "on the Anchor day", which becomes a
  test of its own: 152.960 instead of 141.200 cents.
- "takes back only the Transactions after the day, over the end of a year", whose
  correction of 2.000 cents is on the **Anchor day**: −34.641 instead of −36.641.

Its cases "on the day" and "after the Anchor day" stay. New: a mortgage with such a
correction. Glossary, **Anchor** and **Balance correction**: a correction on the
**Anchor day** puts the **Anchor** itself right and so counts for earlier days. Design
log, D12, against Q19.

#### Point 3: the Balance check before the Anchor day

**15 tell whether day ranges join up.** Create `import/coversDays/` in the domain,
with the type `DayRange`, `{ from: string; to: string }`. `coversDays(span, ranges)`
says whether the ranges hold every day of the span, its first and last day included.
Ranges that overlap or follow each other on the next day join; their order does not
matter. Next days are real calendar days, without the local time zone. Tests: one
range; touching, overlapping, nested and unordered ones; one missing day at the
start, in the middle and at the end; a span of one day; no range; the end of a month,
of a leap February and of a year. Glossary: **Covered days**, the days from the first
to the last readable row of an **Account**'s **Imports**.

**16 store the first and last day of an import.** **Migration** 7, `add the covered
days to imports`: nullable `first_day` and `last_day` on `imports`. It fills them for
stored **Imports** from the first and last day of their **Transactions**; an
**Import** without any keeps null. `commitImport` stores the plan's period, skipped
**Duplicates** included. Both are one step, so that no **Import** is ever stored
without its days in between. Changes in `migrations.test.ts`: the list gains 7, the
name of step 02's helper and the titles say 7, `IMPORTS_COLUMNS` gains the two. New
tests: the days a version 6 database gets; a commit whose first and last rows are
**Duplicates**. Store and read the days through additions to
`test-support/importRows`; its existing functions keep their answers.

**17 say when a balance can't be compared.** `calculated` of the preview's Balance
check becomes `Cents | null`; null means that it can't be compared. Main does not
send null yet. `BalanceCheckNotice` then shows, in the same box:

- "Balance check: can't compare"
- "The CSV states 1.529,60 € on 25 Oct 2026; the account's balance was entered
  later, and the imported files don't cover every day in between. You can import
  anyway."

Change: the type of `balanceCheck` in `channels.test.ts`. The plan's own type in
`planImport` follows in step 18. New **Story**: both texts, the day and the amount;
places and colours are those of `Sample`. Glossary, **Balance check**: it compares
only when it can, and says so when it can't.

**18 compare early balances only when covered.** In `planImport`, for a stated day
before the **Anchor day**: when the ranges of the account's stored **Imports** and
the file's own period cover the days from the stated day to the **Anchor day**,
compare as today; otherwise `calculated` is null, unless the two balances are equal:
then the check keeps both and the notice stays away. From the **Anchor day** on
nothing changes. An **Import** without days counts for nothing; a stored day that is
no calendar day throws, like every malformed value. Change in `planImport.test.ts`:
"on a day before the Anchor day" first stores an **Import** whose days reach from 28
September to 1 October; its values stay. New tests: the same without that **Import**
gives null; equal balances without it stay equal; another account's **Import** does
not count; the file's own period joins a stored range. Design log, D13, against Q19,
with the rule, the copy and the quiet gap.

#### Point 4: the checkbox

**19 centre the checkbox in both states.** Cause: the control lines up with its row
by its first part, the box. An empty box counts from its bottom edge, a checked one
from its check. Measured in a one-line table row, the box stands 2,05 px above the
middle unchecked and 0,59 px checked, the label text 2,64 and 1,19 px. Fix, in
`Checkbox.styles.ts` alone: an invisible first part of text, so the control lines up
by text in both states: a `::before` of `Frame` with a no-break space as its content,
no width, the **Theme**'s `font.bodyLineHeight`, and a negative margin that takes back
the gap. Measured with it, box and label text are 0,25 and 0,34 px off in both states.

New **Story** in `Checkbox.stories.tsx`, seen to fail first: a row of the shared table
styles with a text cell and a checkbox; for both states, after the font has loaded,
the middle of the box and that of the label text (`readTextBox`) are within 0,5 px of
the row's middle, and the box does not move on a click. The same without a label, for
the box. The existing **Stories** stay, above all the accessible names, the width of 16
px without a label, the gap and the wrapped label. If a no-break space changes a name,
stop and report. Design log, D14: a deviation from the prototype's checkbox, which has
the same flaw.

#### Points 5 to 7

**20 save no incomplete mapping of a new bank.** `commitImport` saves a mapping only
when it has a date, an amount and a merchant. Without them a **New bank format** gets
no **Bank profile**, and a known one keeps its saved mapping but gets its last
account. The **Import** itself is stored as today. Failing test first: a file of a new
bank with only **Pending rows** and a mapping without an amount stores no profile;
then the same for a known bank. Design log, D15: closes D1.

**21 note what 22, 28 and the audit need.** Docs only.

- `docs/feature-checklist.md`, row 22: it brings back the button "Review
  uncategorised" of the done card and the hint "Finish later from the sidebar", both
  hidden in 19 (D9). Row 28: it needs a new way to tell that an account is up to date,
  since a file without a **New row** can't be imported (D8).
- Design log, D16: the human approved the audit exception GHSA-p9q2-3w37-w9wr on
  2026-12-30; it expires on 2027-01-15 (D4 names it without the approval).

#### The refactor

**22 share the reader of all tables in tests.** `readTables` stands in
`planImport.test.ts`, `previewImport.test.ts` and `commitImport.test.ts`, line for
line. Move it to `main/db/test-support/readTables/`, taking the **Database**.
Assertions unchanged. Proof: temporarily let `planImport` write a row; the tests that
compare the tables before and after fail in the files that plan.

**23 normalise a bank's labels in one module.** "Any case, without outer spaces"
stands in `columnMapping`, `splitPendingRows` and `readImportRows`. Create
`import/normaliseLabel/` in the domain with its tests, and use it in all three.
`normaliseMerchant` does more and stays. Assertions unchanged.

**24 find the period of the rows in the domain.** Create `import/findPeriod/`: from
rows with a day, the `DayRange` from the first to the last, or null without a row.
`planImport` uses it for the period, `findStatedBalance` for the newest day. Tests:
rows in both directions and unordered, one row, none. Assertions unchanged.

**25 count the kept duplicates in one place.** `PreviewStep`, `SummaryStep` and
`ImportWizard` each work out the found and the kept **Duplicates** from a preview.
Create `countDuplicates/` in the feature, `{ foundCount, keptCount }` from a preview,
with its test, and use it in the three. Assertions unchanged.

**26 share the font loading check in stories.** `loadFontsOf` stands in the
**Stories** of `BalanceCheckNotice`, `ColumnMappingCard` and `DuplicateList`, line for
line, and step 19 may have added a fourth. Move it to the renderer's
`test-support/loadFontsOf/`, with a small **Story** that proves it waits for a face
and rejects for a font that does not exist. Assertions unchanged.

## Decision Document

**For every agent of this refactor**

- No agent calls Storybook's own test tool (`test-run`); stories run through
  `npm run test:stories`.
- If `check:audit` turns red only because an exception has expired, the step stops
  and reports; the driver handles it in a `chore:` commit of its own.
- No step changes a gate file or anything under `.claude/`. No agent builds a guarded
  path or name from pieces to get past a guard: it stops and reports.
- No agent starts, stops or touches the running dev app, its **Data folder** or an
  Electron process of the human's.

**Decided by the human on 2027-01-02.** These win over the PRD, the design log and the
prototype: the account choice, the edit on the **Anchor day**, the **Covered days**,
the centred checkbox and the incomplete mapping, as the steps state them.

**Decided in this plan**

- **A Channel of its own for the Bank detection.** A preview without an account would
  need figures that do not exist: **Duplicates**, balance and months all belong to an
  account. So the preview keeps its shape and its refusal. The cost is that a known
  bank's file is sent and read twice when nothing is picked; a file has at most 5 MB.
- **Detection only when it can matter.** With one account or a picked one its answer
  would change nothing, so it is not asked.
- **The last account is a reference, not a name.** It follows a renamed account and
  goes with a deleted one. The name of the **Bank profile** stays what it was.
- **A click on the tile a file selected is a pick.** The user has then said where the
  file belongs, and a later file does not change it.
- **No look for the disabled zone.** The prototype has none. It keeps its hover colours
  too; only the cursor says that it is disabled.
- **The Preview step uses the Summary step's line.** Same words and look, below the
  tiles, so the first thing in the step stays where the prototype has it.
- **Equal balances show no notice, also when the days are not covered.** A check that
  passes says nothing anywhere else, and after a quiet gap the balances are equal
  because nothing was booked. A notice would worry the user about a right balance.
- **"Can't compare" uses the same box as the difference.** It stands in the same place
  for the same check, and the prototype has no second look for it.
- **The days from the stated day to the Anchor day are both included.** The **Anchor**
  holds at the end of its day, so that day's rows are needed too.
- **An incomplete mapping does not refuse the Import.** The point asks only that it is
  not saved, and the wizard cannot import such a file anyway (D8).
- **Order.** The domain, main and the **Contract** come before the renderer, and the
  renderer can show a null before main sends one, so every step is harmless alone.
- **Small story helpers stay.** The middle of a box, the box of an element and the
  holder are a line or two each, as in 13 and 16.
- **Commit type.** Every step is a `refactor:` commit, those that change behaviour
  included, so the **Ticket check** finds it in this plan.

## Testing Decisions

- A good test checks what the user or the caller gets: texts, places, requests,
  stored rows and returned values, never how a module is wired.
- The layers are those of the feature: domain rules and db modules in Vitest,
  components and the hook in **Stories** with a **Fake bridge**. No new **End-to-end
  test**: no step adds a **User flow**.
- Coverage is enough to move the code: `planImport`, `commitImport` and the guards
  have tests for every refusal, and the wizard and the hook have **Stories** for each
  state. New modules get their own tests.
- Prior art: the **Migration** tests from version to version (02, 16); the tests of
  `previewImport` (05); the handler tests of `import:preview` (06); the hook's
  **Stories** with held answers (10); `Target` and `LongAccountName` of the Summary
  step (13); `Sample` of the notice (17).
- Invented data only, a fixed Today, no network.
- `CLAUDE.md` asks to say so: the refactor-loop's agents write both the code and its
  tests.

## Out of Scope

- **Design bugs: none found.** The File and Preview steps, the footer, the done card
  and the checkbox were read against the prototype's source. What differs is in the
  design log's assumptions, corrections and results, or in the points above. This was a
  read of the sources, not a comparison on screen.
- **Steps 3 and 4 of the prototype's wizard, rules, transfers, the kept original file
  and the reminder.** Features 20 to 23 and 28.
- **The link from a stale account to the Import Page** with that account preselected
  (`SPEC.md`, Data freshness). It belongs to 28, which then has to say whether that
  counts as a pick.
- **An Import from before step 16 whose rows were mostly Duplicates.** Its days are
  those of its stored **Transactions**, which may be fewer than the file had.
- **Code of other features,** except the **Stories** step 11 names.

## Further Notes

For the human. None of these is a step.

- **Your dev app's database moves on.** Once it starts with step 02 or 16, its
  **Database** has version 6 or 7, and the code on `main` refuses to open it until this
  refactor is merged. Copy the **Data folder** first if you need to go back.
- **Audit exceptions expire during this work:** two on 2027-01-08 and the minimatch
  ones on 2027-01-15.
- **The checkbox margins are small.** Within 0,5 px the label text has 0,16 px to
  spare. In a two-line row, as in the list of **Duplicates**, the box measured exactly
  0,5 px off. Both were measured on Windows; CI draws on Linux.
- **Left as they are:** the import plan and the list of accounts each check a stored
  account and its corrections; the **Contract** and the domain each check a calendar
  day; the row type lives with its reader; `useImportPreview` is long, but one state
  machine.
- **Obsolete `.gitkeep` files** lie in many folders that have long had content, also in
  the domain's `import/`. One `chore:` commit could remove them all.
- **A disabled file card that shows a file** (seen in step 08). As step 08 says,
  `disabled` turns off the hidden input, also when the slot shows a file. From step 10
  on, a file can show while no account is chosen. If the card is disabled then, as step
  09 words it, *Replace file* opens no dialog, while a drop on the slot still reports.
  No **Story** covers a disabled card with a file.
