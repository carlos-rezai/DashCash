# 13 categories: refactor plan

## Problem Statement

The categories feature is merged: the **Category kinds**, **Category colours**
and the colour choice in the domain, the four `categories:` **Channels** from
the **Contract** through `main/db/` to the categories provider, CategoryList
with CategoryFormModal, ColourPicker and CategoryMergeModal, the table base
styles, the settle write hook and three **End-to-end tests**. Read against
`CLAUDE.md`, `docs/conventions.md` and `docs/ubiquitous-language.md`, with the
Notes of the tickets, the design log's Implementation Results and the reviews
of PR 30, it shows:

- **A finished save closes a dialog it does not belong to.** Press *Save* in a
  dialog, press *Cancel* while the save is pending, open another dialog: when
  the first save finishes, the second dialog closes, and what was typed in it is
  lost. The settle write hook calls `onSuccess` also when the sender has left
  the screen, on purpose. The two lists pass an `onSuccess` or `onClose` that
  closes whatever is open by then. CategoryList has the bug for the form and for
  the merge dialog. AccountList has it too, for a create, an edit and a delete.
  This is a bug, not a refactor; the human asked for its fix here.
- **Three copies of one piece of state.** CategoryList holds what its form is
  open for and what its merge dialog is open for, each in its own way (`null`
  is closed in one, `''` in the other). AccountList holds the same in two states.
- **Copied story helpers.** The Notifications region, its lookup, the wait for
  its texts, the button that shows three other snackbars, and the copy of a
  field without the links to its label are the same in the **Stories** of
  CategoryFormModal and CategoryMergeModal. The provider's **Stories** hold the
  same small writer three times.
- **Copied test helpers.** The lookup of the rows with a name stands in the
  rename and the merge **End-to-end test**, line for line. The update and merge
  tests in `main/db/` store the same three invented categories and write out the
  same rows; the row of Cash stands in the create test as well.
- **Copied code.** The right-aligned row of actions is the same in the styles of
  both modals. The provider writes "store, then re-read" three times.
- **Words.** "Palette" is an alias to avoid for the **Colour picker**, but
  the picker's styles and **Stories** and two **Token** comments use it. The
  comment of the create module in `main/db/` says the form refuses a taken name;
  it does not (design log Q10), and once all 40 are taken it accepts a taken
  colour too. A comment in the **Fake bridge**'s **Stories** says the
  **Contract** holds one **Channel** so far; it holds eleven.
- **No drift in layers, filing or money.** Every module sits in its **Layer**
  and folder, the feature is reached only through its `index.ts`, `node:sqlite`
  stays in `main/db/`, the colour choice is in the domain, and the feature has no
  money math.

## Solution

Small moves, one at a time:

1. Correct the words.
2. Give the **End-to-end tests**, the db tests and the **Stories** of this
   feature one shared copy of each helper.
3. Write "store, then re-read" and the row of actions once.
4. Prepare the fix: let the **Fake bridge** release a request it holds, and move
   what a dialog is open for into one hook that both lists use.
5. Fix the bug in that hook, in the last step.

Every step but 16 preserves behaviour: what the user sees and does stays as the
**Stories** and the **End-to-end tests** pin it, and no existing assertion
changes. **Step 16 is the single exception.** It is the one approved behaviour
change, and its approval is the human's own request for this plan: "cancelling a
dialog while its save is pending, then opening another, must not let the
finished save close the second dialog".

## Commits

Each **Refactor step** is one `refactor:` commit with the step's number and
description. Run `npm run verify` before committing; every step must leave it
green. Steps 03, 05, 11, 14, 15 and 16 change an **End-to-end test** or the code
behind a **User flow**, so they run `npm run verify:full` instead, which includes
it. No step changes code that Stryker mutates (`packages/domain`, `scripts/`,
`gates/`), so no step needs a **Mutation run**.

- [x] 01 correct two stale comments
- [x] 02 call the colour picker by its glossary name
- [x] 03 share the category row lookup in e2e tests
- [x] 04 share the invented categories in db tests
- [x] 05 store and re-read categories in one place
- [x] 06 share one writer in the provider stories
- [x] 07 share the notifications region in stories
- [x] 08 share the snackbar checks in the stories
- [x] 09 share the other snackbars in the stories
- [x] 10 share the clone without links in stories
- [x] 11 share the row of actions of the modals
- [x] 12 let the fake bridge release a request
- [x] 13 add a hook for what a dialog is open for
- [x] 14 use the dialog hook in the category list
- [ ] 15 use the dialog hook in the account list
- [ ] 16 keep a later dialog open after a save

### What each step does

Every step that adds an assertion or moves one into a helper first confirms
that it still fails without what it covers: change the code temporarily as the
step says, watch the assertion fail, restore the code, and check that `git
status --porcelain` shows only the step's own files (`CLAUDE.md`, Tests). An
assertion that passes either way is dropped. If a step finds that the current
code does not do what the step says, it stops and reports instead of changing
the code.

"Assertions unchanged" below means: the same checks with the same expected
values and messages; only where the helper lives changes.

**01 correct two stale comments.** Only comments.

- On `createCategory` in `main/db/`: main stores a taken name and a taken colour
  too. The form allows a taken name as well, and offers a taken colour only once
  all 40 are taken. Drop "the form refuses them, not main".
- In the **Fake bridge**'s **Stories**, on the **Bridge** seen at run time: any
  name reaches `invoke` there, so the order **Story** also sends invented
  **Channels** and requests through it. Drop "holds one Channel so far".

**02 call the colour picker by its glossary name.** Only comments, and names
local to one stories file. The comment on the grid in ColourPicker's styles and
the two **Token** comments in the **Theme** (the gap between the buttons; the
button, the square and the diagonal) say **Colour picker**, not palette. In
ColourPicker's **Stories**, `PALETTE` becomes `SHOWN_COLOURS`, the type `Palette`
becomes `PickerState`, `expectPalette` becomes `expectColours`, and the comments
follow. The "data palette" in the **Theme** and in YearTable's **Stories** is
SPEC section 2's name for something else and stays. Assertions unchanged.

**03 share the category row lookup in e2e tests.** Create the module
`findCategoryRows` in `e2e/test-support/`, with the body `rowsNamed` has in the
rename and the merge spec: the table's rows with a cell that reads exactly this
name. Both specs import it and drop their copy. The create spec checks the
order of the rows and keeps its own lookup. Assertions unchanged. Proof:
temporarily let the helper look for another name; both specs fail.

**04 share the invented categories in db tests.** In the category rows helper of
`main/db/test-support/`, add the row of Cash as stored, the rows of the three
invented categories (Wages, Books, Garden) and a function that stores the three
in the order the tests use, `storeInventedCategories`. The update and merge tests
use all of it, the create test the row of Cash. The rows stay written out as
literals, never read from the **Migrations** or built from the arguments of the
store call, so a wrong literal still fails a test. The list test expects
**Contract** categories, not rows, and the migrations test pins the
**Migration** itself; both stay as they are. Assertions unchanged. Proof:
temporarily change the colour in the shared row of Books; tests in the update and
the merge file fail.

**05 store and re-read categories in one place.** In the categories provider,
one local function takes the send of a write, waits for it, then re-reads the
list; create, update and merge each call it with their own send. Keep three
things: a rejected write rejects without a re-read, the promise resolves only
once the re-read has settled, and the three functions keep their identity when
the list changes, as today (memoise them on the read function alone, apart from
the read state). The provider's **Stories** stay green unchanged. This shape was
tried with the repository's TypeScript, ESLint and **Stories**.

**06 share one writer in the provider stories.** In the provider's **Stories**,
the writer, the updater and the merger are the same component around another
call, and the three "once ready" functions press another button. Write one
writer, which takes its button's label and the call it makes on the provider's
state, one render function and one function that waits for the first read and
presses the button. Drafts, updates, merges, labels and every **Story**'s checks
stay. Assertions unchanged. Proof: temporarily leave the re-read out of the
provider; the re-read **Stories** of all three writes fail.

**07 share the notifications region in stories.** Create the module
`Notifications` in the renderer's `test-support/`: the React component that both
modals' **Stories** define, SnackbarHost with the store's items, as AppSnackbars
renders it. A feature's **Stories** may not import AppSnackbars from the App
**Layer**, which is why the copy exists; say so in its comment. A small stories
file proves that a notified snackbar shows in the region and that its close
button removes it. CategoryFormModal's and CategoryMergeModal's **Stories**
import it. Assertions unchanged.

**08 share the snackbar checks in the stories.** Create two modules in the
renderer's `test-support/`: `findNotifications`, the one region named
"Notifications" (today `theRegion`), and `waitForSnackbars`, which waits until
that region shows exactly these texts from the top. One small stories file each
proves them, on step 07's `Notifications`: the region is found; the wait passes
for the texts in their order and rejects for another order. Both modals'
**Stories** import them. The settle write hook's **Stories** keep their own
`waitForSnackbars`: they read plain text from the store on purpose. Assertions
unchanged.

**09 share the other snackbars in the stories.** Create the module
`OtherSnackbars` in the renderer's `test-support/`: the button that shows three
invented snackbars, one without a key, one under a key of its own and an earlier
error under the key it is given, as CategoryFormModal's **Stories** have it. It
exports the button's label and the three titles beside it. Its small stories
file proves the three titles in order, and that a later snackbar under the given
key takes the place of the earlier error. Both modals' **Stories** import it;
CategoryMergeModal's pass their error's key. Assertions unchanged.

**10 share the clone without links in stories.** Create the module
`cloneWithoutLinks` in the renderer's `test-support/`, built on
`cloneWithoutIds`: a deep copy that also drops the `for` of every label (today
`withoutLinks`). Its small stories file proves with `isEqualNode` that two
renders of the same FormField are equal, that a field with another label is not,
and that the original keeps its links. Both modals' **Stories** import it.
Assertions unchanged. Proof: temporarily keep the `for`; the first check fails.

**11 share the row of actions of the modals.** Create the module `modalActions`
in the renderer's `styles/`, beside the table base styles, with one styled row,
`ModalActions`: the buttons at the right, `--space-2` apart, no padding above.
CategoryFormModal and CategoryMergeModal use it and drop their own `Actions`; a
styles file left empty goes. CategoryList's `Actions` is another row and stays.
Both modals' `Layout` **Stories** already pin each of its rules. Proof:
temporarily remove the gap, then the alignment; both `Layout` **Stories** fail
each time.

**12 let the fake bridge release a request.** Test support only. A **Channel**
listed as `pending` keeps its requests waiting for ever today. Add
`release(channel)` to what `installFakeBridge` returns: every request that waits
on the **Channel** is now answered by its handler, and later requests on it are
answered at once. Without a call nothing changes, and `failing` still wins over
`pending`. `installFakeAccounts` and `installFakeCategories` return it unchanged.
Add **Stories** beside the existing ones: a waiting request is answered after the
release and not before; one on another pending **Channel** goes on waiting; a
later request is answered. Proof: temporarily let `release` do nothing, then let
it release every **Channel**; a **Story** fails each time.

**13 add a hook for what a dialog is open for.** Preparation for step 16, no
behaviour yet. Create the hook `useDialog` in the renderer's `hooks/`. It returns
`openFor`, the id the dialog is open for, `''` for a new one and `null` while it
is closed; `open(id)`; and `close()`. For now it is as simple as the state it
replaces: `close()` closes whatever is open. A stories file with a small consumer
proves: closed at first; open for an id; open for `''`, which is not closed; open
for another id while open; closed again. Do not write a **Story** for a `close`
kept from an earlier opening: today's answer to that is the bug, and step 16
gives the right one. Nothing uses the hook yet.

**14 use the dialog hook in the category list.** CategoryList calls the hook
twice, once for the form and once for the merge dialog, in place of its two
states. Both modals get `open` from `openFor` and `''` as `categoryId` while
closed. `onClose` of both still closes both, and each `onSuccess` is the `close`
of its own dialog (design log D1). CategoryList's **Stories** stay green
unchanged, `EscapeClosesBoth`, `CancellingMergeClosesBoth`,
`CancellingRenameClosesBoth`, `MergingKeepsRename` and `SavingKeepsMerge`
included.

**15 use the dialog hook in the account list.** AccountList calls the hook once,
in place of its two states; `onClose` of AccountFormModal is the hook's `close`.
AccountFormModal does not change. AccountList is not this feature's code; it is
here only because the same bug sits in it (step 16). Its **Stories** stay green
unchanged.

**16 keep a later dialog open after a save.** The fix, and the one behaviour
change. The human asked for it by name; that request is its approval.

*The rule.* A dialog that was cancelled while its write is pending, and any other
dialog opened after it, are two openings. What a finished write closes is only
the opening it was sent from.

*Where the fix goes.* In `useDialog` alone, one module; both lists and all three
dialogs get it at once:

- Each opening gets an identity of its own, so two openings for the same id, or
  two for a new category, are told apart. Keep a fresh object per opening in the
  state, not the id.
- `close()` closes only the opening that was on screen in the render that handed
  it out, and does nothing when another one is open by then. A write keeps the
  `onSuccess` it was sent with, so it keeps the right `close` without any change
  in the modals or in `useSettleWrite`.
- `open(id)` for the id the dialog is already open for keeps that opening. By
  keyboard *New category* can be pressed again under its open form; the form
  stays the same one, so its save must still close it.

*What stays as it is.*

- `useSettleWrite` does not change. It still dismisses the write's error and
  calls `onSuccess` after the sender has left, and its **Story**
  `SuccessAfterTheSenderLeft` stays true.
- A merge still closes its dialog: the re-read removes the category and the dialog
  with it, `onSuccess` is called whether or not the dialog is gone by then, and
  its `close` clears its own opening, so nothing stale is left.
- A deleted account still closes its form: `onDeleted`, then `onClose`.
- *Cancel*, *Close*, Esc and the backdrop close what is on screen; in
  CategoryList they close both dialogs.
- A second dialog for a category that the finished merge deletes still
  disappears, because its category is gone. That is not this bug.

*First the failing stories, in the same commit.* Write them before the fix, run
them, and report the failing output. Each fails today at its last check, the
second dialog no longer in the document. Each holds the write with `pending`,
presses the button that sends it, presses *Cancel*, opens the second dialog,
keeps its element, releases the **Channel** (step 12), waits for the second list
request and two animation frames, and expects **that same element** still in the
document with what was entered in it.

- CategoryList: a rename of Pets, then a rename of Rent.
- CategoryList: a rename of Pets, then a rename of Pets again. The second form
  was opened before the save finished; check a name typed in it.
- CategoryList: *New category* twice, another name typed in the second form.
- CategoryList: a merge of Pets into Cash, then the merge dialog of Rent with
  Groceries picked.
- CategoryList: a rename of Pets saved but **not** cancelled, then a rename of
  Rent opened under it.
- AccountList: an edit, then *New account*.
- AccountList: a delete, closed with the dialog's *Close* button, since the
  confirmation has no *Cancel*; then *New account*.
- The hook: a `close` kept from the first opening, called while a second one is
  open for the same id, leaves the second open.

*Two stories guard the fix* and pass today, so they are proved against a
temporary change instead: let every `open` start a fresh opening, and both must
fail. In CategoryList: *New category* pressed again under its form while the
create is pending; it is the same form, and the finished create closes it. In the
hook: `open` with the id it is open for keeps the opening, so an earlier `close`
still closes it. Prove the fresh identity too: temporarily compare the openings
by id; the **Stories** that open the same dialog twice must fail.

*Tried before this plan was written*, with the code reverted afterwards: with
steps 12 to 15 in place, the seven list **Stories** above failed for this reason
and every existing one passed; with the fix in the hook, all **Stories** of the
repository passed. **No existing assertion contradicts the fix.** If one does
fail, stop and report it; do not edit it.

Last, correct the comments: the hook says whose opening `close` closes. The
comment in CategoryList that a write that succeeds closes its own dialog alone is
now true in every case.

## Decision Document

- **Scope.** The categories feature's modules, **Stories** and tests, its three
  specs, the **Fake bridge** it extended and two of its **Token** comments. One
  exception, for the fix alone: AccountList, and in it only what its dialog is
  open for. No gate file and nothing under `.claude/` changes (`CLAUDE.md`, "Ask
  first").
- **The one behaviour change** is step 16, asked for by the human. It is the last
  step, and one module changes besides the **Stories**.
- **Why not in `useSettleWrite`.** Dropping `onSuccess` once the sender has left
  would fix the lists too, but it contradicts what the hook promises: tried, it
  fails `SuccessAfterTheSenderLeft` at its last assertion, that `onSuccess` has
  been called once. A merge would also depend on timing: its `onSuccess` would run
  only as long as React has not yet removed the dialog of the merged category.
  The hook knows about writes, not about which dialog is open; the lists do.
- **Why a hook and not three local fixes.** Three dialogs in two features need
  the same rule, with two details easy to forget: the same id twice, and the same
  dialog opened again. More lists with dialogs follow (rules, 14). `hooks/` is
  where a hook of several features lives.
- **`useDialog`'s interface** is `openFor`, `open(id)` and `close()`; `null` is
  closed and `''` is a new one. It is a word of the code, not a domain term, so
  the glossary does not change.
- **No other interface changes.** The props of the four **Feature components** and
  of AccountFormModal, the state of `useCategories`, the **Channels**, the
  **Database** schema and the domain stay as they are. The optional `onSuccess` of
  the two modals stays (design log D1).
- **Shared helpers live in the nearest `test-support/`,** one module each,
  functions named verb first, as 11 decided. In the renderer each is proved by its
  own **Story**; helpers for **End-to-end tests** and the rows helper have no test
  of their own, since the tests that use them check them. Shipping code never
  imports any of them (**Layer rule**, enforced).
- **The row of actions is a style, not a Component,** beside the table base
  styles, because the Component Inventory has no such part.
- **Commit type.** Every step, step 16 and those that touch only tests or comments
  included, is a `refactor:` commit with its step number, so the **Ticket check**
  finds it in this plan.

## Testing Decisions

- A good test checks what the user or the caller gets: what a **Play function**
  can click, press and read, the requests the **Fake bridge** received, the rows
  in an in-memory **Database**. It never asserts on private helpers or on how a
  module is wired inside.
- Coverage is enough to refactor. Both modals have **Stories** for every state,
  each save, rejection, retry and second press; CategoryList for opening, saving
  and cancelling each dialog and for both open at once; the provider for every
  read and re-read; the db modules for every request and refusal. The one gap is
  the bug itself: no **Story** settles a write after its dialog was cancelled.
  Step 12 makes that testable, and step 16 tests it.
- New tests: the **Stories** of the shared story helpers (07 to 10), of the
  release (12), of the hook (13) and of the fix (16).
- Prior art: `findReference` and `cloneWithoutIds` with their **Stories** (07 to
  10); the table base styles (11); the held writes in the settle write hook's
  **Stories** (12, 16); that hook's small consumer (13); `MergingKeepsRename` and
  `SavingKeepsMerge`, which keep a dialog's element and expect it still in the
  document (16).
- Tests stay deterministic, offline and on invented data: no new waits but the
  existing two animation frames and short pause.
- `CLAUDE.md` asks to say so: the refactor-loop's agents write both the code and
  its tests.

## Out of Scope

- **Bug to fix later: medium Buttons without an icon are 22 px wider than the
  prototype's.** The hidden loading face reserves the Loader's 16 px and a 6 px
  gap, since commit 4dfbcd3 in ticket 12 of the design-system. It is older than
  this feature: the Button's folder is identical before and after PR 30. By the
  human's decision it has no step here; it goes into the Later table of
  `docs/feature-checklist.md`.
- **Design.** A read of `CategoryList.dc.html` and `CategoriesPage.dc.html`
  against the components found no other difference beyond the design log's
  assumptions (the singular of the counts, their grouping, the failed read) and
  the rules left out in the tickets' Notes, so there is no other design bug to
  list.
- **A form opened again before its save has finished** shows the values stored
  until then, not the ones on their way; saving it writes those back. Step 16
  keeps such a form open and does not change what it holds.
- **The Modal's focus.** That both dialogs can be open by keyboard comes from the
  Modal, which does not hold the focus (11's plan lists it).
- **Code of other features,** AccountList in step 15 excepted.
- **Every gate file and `.claude/`.** The evidence points at none.

## Further Notes

For the human. None of these is a step.

- **Copies left in the accounts feature.** AccountFormModal's **Stories** hold the
  same `Notifications` and region lookup as steps 07 and 08, and its
  `ConfirmActions` is the row of step 11. They can move onto the shared ones when
  that feature is next touched. They hold a copy of step 09's `OtherSnackbars`
  too.
- **The row of Cash in the start test.** `startApp.test.ts` in `main/` writes out
  the same row as step 04's `CASH_ROW`. Step 04 names only the create, update and
  merge tests, so it stays as it is.
- **YearTable on the table base styles.** The design log (Q30) says the
  refactor-loop may move it. It is the design-system's code, and it differs in the
  row's hover (6 %, not 4 %), the header cell's vertical alignment and width, and a
  month's inset, so it is left for a ticket of its own.
- **Two providers of one shape.** The categories and the accounts provider read at
  mount and again after each write in the same way (design log, Trade-offs). With
  the rules (14) there will be a third; that is the moment to decide on a shared
  one.
- **Considered and left as they are.** `noop`, `pause`, `channelsAsked`,
  `WhenReady` and the box helpers in the stories files are a few lines each, as 08
  and 11 left such helpers. The **Contract**'s guards each begin with the same
  check for a plain object, those of the settings and the accounts too.
- **Tickets 16, 20 and 24** say that a successful write calls `onClose`. That
  holds only without `onSuccess`; design log D1 and ticket 25's Notes cover it.
- **The formatting tree test is close to its timeout.** In one of step 01's runs
  of `npm run verify`, `gates/formatting/formattingTree.test.ts` timed out at
  60 s (it ran 80 s) beside the other tests, though `format:check` had passed on
  the same tree just before. Alone it takes 35 s. It is a gate file, so it is
  left for the human.
- **Two things step 05 keeps are pinned by no story.** With the categories
  provider temporarily changed to re-read after a rejected write too, and then
  to give its three functions a new identity with every read, all **Stories**
  still passed. The wait for the re-read is pinned, by `CreateWaitsForTheReRead`,
  `UpdateWaitsForTheReRead` and `MergeWaitsForTheReRead`.
- **`failing` over `pending` is pinned by no story of the Fake bridge.** None
  lists one **Channel** in both. Step 12 keeps the order as it was.
