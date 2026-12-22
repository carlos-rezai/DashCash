# 11 accounts: refactor plan

## Problem Statement

The accounts feature is merged: the **Account types**, **Balance today**,
**Euro input** and goal sentence in the domain, the four `accounts:`
**Channels** from the **Contract** through `main/db/` to the accounts
provider, AccountCard, AccountList and AccountFormModal, the snackbar store
with its host in the App, the `Cents` lint rule and three **End-to-end
tests**. Read against `CLAUDE.md`, `docs/conventions.md` and
`docs/ubiquitous-language.md`, with the Notes of the tickets and of the two
reviews of PR 27, it shows:

- **Copied end-to-end helpers.** `waitOutSplash` stands in four specs, line
  for line, "Reopen on the last page" included. `openAccounts` stands in the
  three account specs. `createTheAccount` stands in two of them, edit and
  delete; the review said three, but the create spec holds the same steps
  inline in its test. The lookup of the grid's items through the *New
  account* tile is written three times as well.
- **Copied story helpers.** Two `withoutIds` with different bodies: the
  AccountsPage's drops the element's own attributes, the AppSnackbars' keeps
  them. `expectFocusRing` and `textsOf` are the same in the AccountCard's and
  the AccountList's **Stories**; `reference` is the same in those two and in
  the AccountFormModal's.
- **Copied unit test helpers.** The four `api/` tests each hold the same
  stubbed **Bridge**. The create, update and delete tests in `main/db/` each
  hold the same rows writer and reader.
- **The `invalid` rule is written twice** in AccountFormModal: once for the
  disabled button and again as the guard of `save()`, blank name included.
  The button is the only way to `save()`, so the name half can never decide
  anything there; the balance half also narrows the balance to **Cents**.
- **Save and delete settle a write in two copies**: release the lock, dismiss
  the action's error and go on, or release it and show the error.
- **Stale comments.** In AccountFormModal, "Set while a save is pending"
  (ticket 24 made the delete use the same lock), "The snackbar key and title
  of the error a rejected save shows" (three pairs since tickets 20 and 24,
  one of them the delete's) and "creates or edits an account" (it deletes one
  too). In AccountList's styles, the tile "that will create an account" (it
  does since ticket 16).
- **Uneven names.** The accounts provider imports the three write calls as
  `sendAccount`, `sendUpdate` and `sendDelete`. It also writes the read of
  the list twice, at mount and after a write.
- **An ambiguous glossary line.** In the Relationships, "until recurring
  items exist; until then it shows no projection" can be read as "until
  recurring items exist", when the projection feature (19) is meant.
- **Focus falls out of the dialog** (ticket 23's Note). Pressing *Delete*
  removes the focused button, so a keyboard user has to find the
  confirmation again from the top of the page. Confirmed in the code: nothing
  sets the focus when the confirmation replaces the form.
- **No drift in layers, filing or money.** Every module sits in its **Layer**
  and folder, the feature is reached only through its `index.ts`,
  `node:sqlite` stays in `main/db/`, and all money math is in the domain. The
  other Notes list prototype rules left out because they change nothing
  visible, and **Tokens** for the human to confirm; they are no findings.

## Solution

Small moves, one at a time:

1. Reword the glossary line.
2. Give the **End-to-end tests**, the **Stories** and the unit tests one
   shared copy of each helper, in the `test-support/` folder nearest to them.
3. Even the names in the accounts provider and read the list in one place.
4. In AccountFormModal, pin the one lock that save and delete share, then
   write the `invalid` rule once, correct the comments and settle every write
   in one place.
5. Move the focus to *Keep account* when *Delete* asks for confirmation, and
   back to *Delete* when *Keep account* is pressed.
6. Let `openAccounts` check the Page heading's exact name.

Every step but 21 preserves behaviour: what the user sees and does stays as
the **Stories** and the **End-to-end tests** pin it, and no existing assertion
gets weaker; step 22 makes one stricter. **Step 21 is the single exception.**
It changes behaviour, for the keyboard only, because the human asked for it by
name.

## Commits

Each **Refactor step** is one `refactor:` commit with the step's number and
description. Run `npm run verify` before committing; every step must leave it
green. Steps 02 to 05, 14, 15, 17, 19, 21 and 22 change an **End-to-end
test** or the code behind the account **User flows**, so they run `npm run
verify:full` instead, which includes it. No step changes code that Stryker mutates
(`packages/domain`, `scripts/`, `gates/`), so no step needs a **Mutation
run**.

- [x] 01 reword the projection line in the glossary
- [x] 02 share wait out splash in the e2e tests
- [x] 03 share open accounts in the e2e tests
- [x] 04 share create account in the e2e tests
- [x] 05 share the grid items lookup in e2e tests
- [x] 06 add clone without ids to test support
- [x] 07 use clone without ids in snackbar stories
- [x] 08 use clone without ids in the page stories
- [x] 09 share the focus ring check in the stories
- [x] 10 share the reference lookup in the stories
- [x] 11 share the text reader in the stories
- [x] 12 share the stubbed bridge in the api tests
- [x] 13 share the account rows in the db tests
- [x] 14 even the api import names in use accounts
- [x] 15 read the accounts in one place
- [x] 16 pin that a pending save blocks the delete
- [x] 17 write the invalid rule once in the form
- [x] 18 fix the stale comments in the account form
- [x] 19 settle account writes in one place
- [x] 20 fix the tile comment in the list styles
- [x] 21 move focus with the delete confirmation
- [x] 22 check the exact accounts heading in e2e tests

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

**01 reword the projection line in the glossary.** In the Relationships of
`docs/ubiquitous-language.md`, replace the line that starts "From the
projection feature (19), an **Account** without **Imported history**" with:
"Until the projection feature (19), an **Account** without **Imported
history** shows no projection; from then on its **Balance today** is projected
flat, and 0 for a credit card, until recurring items exist." The mark at the
start of the line stays. No other line changes.

**02 share wait out splash in the e2e tests.** Create the module
`waitOutSplash` in `e2e/test-support/`, beside the **App fixture** and
importing `expect` from it, with the **Splash**'s name and the function as the
four specs have them. The create, edit and delete account specs and "Reopen on
the last page" import it and drop their copies. "Start the app" keeps its own
two checks: it does other work between them. Assertions unchanged.

**03 share open accounts in the e2e tests.** The same for `openAccounts`, with
the navigation's name and the Page's name, used by the three account specs.
Drop constants a spec no longer uses. Assertions unchanged.

**04 share create account in the e2e tests.** Create the module
`createAccount` in `e2e/test-support/`: it takes the window and the invented
account (name, the type's label, the balance as typed), and does what
`createTheAccount` does, the checks that the tile opens the form and that the
form closes included. The edit and delete specs call it with their account.
The create spec calls it too, in place of its inline steps, which are the same
ones; its own checks of the card, before and after the relaunch, stay in the
spec. Its message "the modal closed" becomes the helper's; what is checked
stays.

**05 share the grid items lookup in e2e tests.** Create the module
`findGridItems` in `e2e/test-support/`: it waits for the *New account* tile
and returns the locator of the grid's items, the tile among them. The three
account specs use it and keep their own counts and checks on the items. The
edit spec's `theOneCard` stays, built on it. Assertions unchanged.

**06 add clone without ids to test support.** Create the module
`cloneWithoutIds` in the renderer's `test-support/`, beside `stripIds`, with
the AppSnackbars' body: a deep copy of the element, **its own attributes
kept**, without any `id` and without the `url(#…)` references to them, on the
element itself as on everything inside it. The name starts with a verb
(`docs/conventions.md`, Naming). Its stories file, titled `Test
support/cloneWithoutIds`, proves with `isEqualNode` that two renders that
differ only in their ids are equal, the element's own `id` included; that
another shape is not equal; that a different attribute on the element itself
is not equal; and that the original keeps its ids. Proof: temporarily copy
only the element's contents; the third check fails. Nothing uses it yet.

**07 use clone without ids in snackbar stories.** Delete the AppSnackbars
stories' `withoutIds` and import `cloneWithoutIds`; the bodies are the same.
Assertions unchanged. Proof: temporarily give the reference host another
title; `NotifyShowsError` fails.

**08 use clone without ids in the page stories.** Delete the AccountsPage
stories' `withoutIds`. The page and its reference sit in two wrappers that
differ on purpose (one hidden, each with its own test id), so the **Story**
compares contents, never the wrappers: move the child nodes of each
`cloneWithoutIds` copy into a fresh, attribute-free `div` and compare those
two with `isEqualNode`, as today. Do not compare only the first child: a
second element beside the PageLayout must keep failing. Proof: temporarily
give the reference another subtitle, then render a second element beside the
page's PageLayout; the **Story** fails both times.

**09 share the focus ring check in the stories.** Move `expectFocusRing`, the
same in the AccountCard's and AccountList's **Stories**, into the renderer's
`test-support/` as its own module, the accent colour written out as they have
it. A small stories file proves it on a plain button reached with
`userEvent.tab()`, and proves that it rejects for a button without focus. Both
stories files import it. Assertions unchanged.

**10 share the reference lookup in the stories.** Move `reference`, the same
in the AccountCard's, AccountList's and AccountFormModal's **Stories**, into
the renderer's `test-support/` as `findReference`: the first element inside
the test id, an error naming the test id when there is none. A small stories
file proves both. The three stories files import it. Assertions unchanged.

**11 share the text reader in the stories.** Move `textsOf`, the same in the
AccountCard's and AccountList's **Stories**, into the renderer's
`test-support/` as `readTexts`: every non-empty text in document order. A
small stories file proves the order over nested elements and that an empty
text is left out. Both stories files import it. Assertions unchanged.

**12 share the stubbed bridge in the api tests.** Move `stubBridge` and its
call type, the same in the four accounts `api/` tests, into the renderer's
`test-support/` as its own module. It takes a `Promise<unknown>` (a type
parameter used once fails the lint) and still hands back the very promise it
was given. A small unit test beside it proves that it records each
**Channel** with its request, in order, and returns that promise. Each `api/`
test keeps its own `afterEach` that removes the stub. The three app-shell
`api/` tests keep their copies (Further Notes). Assertions unchanged.

**13 share the account rows in the db tests.** Create the module
`accountRows` in `test-support/` of `main/db/`: `storeAccount`,
`storeCorrection` and `readAccountRows`, the update and delete tests' helpers
with the **Database** as their first parameter. The create, update and delete
tests use it. The create test's own `storeAccount` writes the same row as the
shared one with its defaults, and its reader gains only the order of the
corrections. The list test keeps its writer, which takes other fields.
Assertions unchanged. Proof: temporarily let the shared reader leave out the
corrections; tests in both the update and the delete file fail.

**14 even the api import names in use accounts.** In the accounts provider,
import `createAccount` as `sendCreate`, beside `sendUpdate` and `sendDelete`.
Nothing else changes.

**15 read the accounts in one place.** In the accounts provider, the mount
effect calls the same function that re-reads after a write, instead of its own
copy; name it for both uses (`readAccounts`) and place it above the effect.
Reword its comment and the provider's, which says the accounts are read once
at mount: they are read at mount and again after each write. Its **Stories**
(`Loading`, `Ready`, `Failed`, `OneReadAtMount` and the re-read ones) stay
green unchanged.

**16 pin that a pending save blocks the delete.** Add a **Story** to
AccountFormModal: with `accounts:update` pending, press *Save changes*, wait
for the one update, press *Delete*, then *Delete account*, give the page time
to answer, and expect no `accounts:delete` request, the confirmation still
open, and neither `onDeleted` nor `onClose` called. Proof: temporarily give
the delete a lock of its own; only this **Story** fails. It guards step 19.
Only **Stories**.

**17 write the invalid rule once in the form.** In AccountFormModal, `save()`
returns early on the lock or on `invalid`, and repeats neither half of the
rule. TypeScript narrows the balance to **Cents** through the constant
`invalid`, so no other null check, cast or `!` is needed; this was tried with
the repository's TypeScript and ESLint. `invalid` must stay an unannotated
`const` for that. `CreateDisabledUntilValid`, `EditSaveDisabledUntilValid` and
the save **Stories** stay green unchanged.

**18 fix the stale comments in the account form.** Only comments, in
AccountFormModal: the lock is set while a save or a delete is pending, so
neither is sent twice nor beside the other; each pair of constants is the
snackbar key and title of the error a rejected create, save or delete shows,
and the same action's success dismisses it; the Modal creates, edits or
deletes an account.

**19 settle account writes in one place.** In AccountFormModal, `save()` and
the delete hand their pending write, the key and title of its error and what
follows a success to one local function. It sets the lock, and once the write
settles releases it, then either dismisses that error and goes on, or shows
it. The order stays: lock released, error dismissed, `onDeleted` (delete
only), `onClose`. The lock stays one for both (step 16). Each error's key and
title become one constant, their values unchanged. Step 18's comments stay
true. All save, rejection, retry and pending **Stories** stay green unchanged.

**20 fix the tile comment in the list styles.** Only the comment above the
tile in AccountList's styles: the dashed tile creates an account.

**21 move focus with the delete confirmation.** The one step that changes
behaviour, in both directions. In AccountFormModal:

- **In.** When the confirmation replaces the form, move the focus to its
  *Keep account* button: an effect that runs when the confirmation opens finds
  the first button in the confirmation's actions row through a ref on that
  row, as FormField finds its control.
- **Back.** When *Keep account* brings the form back, move the focus to its
  *Delete* button, the first button in the form's actions row, found the same
  way. Only a press of *Keep account* does this: opening the Modal, to create
  or to edit, leaves the focus as it is today, also when React runs an effect
  twice at mount, so do not tell the two apart by skipping the first run.

The Button gets no new prop, and the Modal does not change.

**Assumption:** *Keep account* takes the focus, not *Delete account*. The
delete cannot be undone, so the key a user presses next should do the harmless
thing: a doubled Enter on *Delete* then returns to the form, and a held one
only goes back and forth between the two, where on *Delete account* it would
delete at once. *Delete account* is one Tab further.

Add no styling: a keyboard user sees the existing focus ring, a mouse user
sees nothing new, because Chromium does not match `:focus-visible` when the
script moves the focus after a mouse press (checked with real mouse and key
presses). Add two **Stories**, each driving the focus with `userEvent.tab()`
and the keyboard:

- **In.** From the edit form, reach *Delete*, press Enter, and expect the
  focus on *Keep account* with the ring (step 09's check); then one more Tab
  and expect the focus on *Delete account*. Proof: temporarily remove the move
  in; the **Story** fails at the first focus check.
- **Back.** From the edit form, expect first that opening it did not focus
  *Delete*; then reach *Delete*, press Enter, press Enter on *Keep account*,
  and expect the form back with the focus on *Delete* and the ring. Proof:
  temporarily remove the move back; the **Story** fails at the last focus
  check. Then temporarily move the focus to *Delete* on every opening; it
  fails at the first.

Every other **Story** stays green unchanged.

**22 check the exact accounts heading in e2e tests.** The human asked for this
step by name. In `openAccounts` of `e2e/test-support/`, the check of the
Page's heading gets `exact: true`, as the Sidebar button beside it has, so a
heading that only contains the word "Accounts" no longer passes. This makes a
check stricter and changes nothing in the app. Only the helper changes; the
three account specs stay as they are. Proof, both ways: with the real Page the
three account specs pass; then temporarily set the AccountsPage's title to
"Accounts overview", and all three fail at "the Accounts Page". Restore the
title, and report both results.

## Decision Document

- **Scope.** The accounts feature's modules and **Stories**, the AccountsPage
  and AppSnackbars **Stories**, the renderer's, `main/db/`'s and `e2e/`'s
  `test-support/`, the db and `api/` tests of the feature, the three account
  specs, one glossary line, and, because the human named it, the copied helper
  in "Reopen on the last page". No gate file and nothing under `.claude/`
  changes (`CLAUDE.md`, "Ask first").
- **The exception.** Step 21 alone changes behaviour: after *Delete*, the
  focus is on *Keep account* instead of nowhere, and after *Keep account* it
  is on *Delete* again. What the mouse user sees does not change. The
  prototype handles the mouse only and says nothing about it; the human asked
  for both directions by name.
- **Shared helpers live in the nearest `test-support/`,** one module
  each, its functions named verb first. In the renderer each helper that reads the page is proved
  by its own **Story**, as 06 and 08 decided, and the stubbed **Bridge** by a
  unit test. Helpers for **End-to-end tests** have no test of their own, as
  the **App fixture**: the flows check them. The rows helpers are proved by
  the three tests that use them. Shipping code never imports any of them
  (**Layer rule**, enforced).
- **One way to compare without ids.** The shared copy keeps the element's own
  attributes, the stricter of the two bodies. The one **Story** that must
  ignore its wrapper says so itself, by comparing the contents. `stripIds`
  stays for its other callers.
- **The create flow uses the shared create helper.** The human asked for the
  copies to go, and the create spec's inline steps are the third copy. The
  helper carries the same checks, so the flow proves as much as before.
- **One lock for every write of the form.** A pending save blocks the delete
  and the other way round. It was so without a test; step 16 pins it.
- **`invalid` is the only validity rule in the form.** The disabled button
  and `save()` both read it. The **Contract**'s guard still checks each
  request in the **Main process**.
- **No interface changes.** The props of the three **Feature components**, the
  `useAccounts` state, the **Channels**, the **Database** schema and the
  domain stay as they are.
- **Commit type.** Every step, those that touch only tests, comments or docs
  included, is a `refactor:` commit with its step number, so the **Ticket
  check** finds it in this plan.

## Testing Decisions

- A good test checks what the user or the caller gets: what a **Play
  function** can click, press and read, the focused element, the requests the
  **Fake bridge** received, the rows in an in-memory **Database**. It never
  asserts on private helpers or on how a module is wired inside.
- Coverage is enough to refactor. AccountFormModal has **Stories** for every
  form state, both disabled buttons, every save, rejection and retry, and a
  second press while pending; the accounts provider for every read and
  re-read; the db modules for every request and refusal. The one gap found,
  the lock shared by save and delete, is closed by step 16 before step 19
  relies on it.
- New tests: the **Stories** of the shared story helpers (06, 09, 10, 11), the
  unit test of the stubbed **Bridge** (12), the pin (16) and the two focus
  **Stories** (21).
- Prior art: `stripIds` and its **Story** (06); `readComputedShadow` (09 to
  11); `watchConnections` in `main/db/` (13); `DeleteSecondPressWhilePending`
  (16); the keyboard **Stories** of AccountCard and AccountList, which drive
  the focus with `userEvent.tab()` (21).
- Tests stay deterministic, offline and on invented data: **Today** 26 Oct
  2026, the invented sample accounts, no new waits but the existing short
  pause.
- `CLAUDE.md` asks to say so: the refactor-loop's agents write both the code
  and its tests.

## Out of Scope

- **Bug to fix: the `ROLLBACK` in `updateAccount`.** When SQLite has already
  rolled the transaction back, as a full disk does, the `ROLLBACK` in the
  error path throws "no transaction is active" and hides the original error.
  It is the bug 08's plan lists for `writeUserSettings`, copied; the page only
  sees a rejected write either way. The fix changes which error is thrown, so
  it needs a ticket.
- **Design.** A read of the three `.dc.html` files against the components found
  nothing that differs from the prototype beyond the human's
  deviations D1 to D4, the rules left out in the tickets' Notes and the
  accessibility assumption (Q16), so there is no design bug to list.
- **The Modal's focus.** It neither takes the focus when it opens, keeps it
  inside, nor returns it when it closes. That is the design-system's Modal and
  a new behaviour, not a refactor.
- **Code of other features,** the copied helper in "Reopen on the last page"
  excepted.
- **Every gate file and `.claude/`** (Further Notes).

## Further Notes

For the human. None of these is a step.

- **One transaction helper for `main/db/`.** `updateAccount`,
  `writeUserSettings` and `migrateDatabase` write the same begin, commit and
  roll back. A ticket for the `ROLLBACK` bug could fix all three in one shared
  module.
- **HTML strings compared outside this feature.** The App's, AppShell's,
  Sidebar's, LoadingOverlay's and SnackbarHost's **Stories** still compare
  markup as strings, written before `docs/conventions.md` asked for
  `isEqualNode`. `cloneWithoutIds` could replace `stripIds` there.
- **Copies left in other features.** The three app-shell `api/` tests hold the
  same stubbed **Bridge** as step 12's, and the Sidebar's **Stories** a focus
  ring check without the check of the focused element.
- **A gate file, from ticket 04's Note.** dependency-cruiser silently skips
  imports it cannot resolve; a `not-to-unresolvable` rule would make
  `lint:deps` fail on them. It changes `.dependency-cruiser.js`, so it is
  yours to approve, for the next gate-maintenance feature.
- **Icon snackbars, from ticket 14's Note.** The snackbar store carries no
  icon names, because `hooks/` may not import `primitives/`. The first ticket
  that shows an icon snackbar has to decide how.
- **Considered and left as they are.** `cleanedCopyOf` in the
  AccountFormModal's **Stories** removes other attributes than
  `cloneWithoutIds` and keeps the `url(#…)` references, so merging them would
  loosen a check. `formatCents` and `formatCentsForInput` both group the euros
  and pad the cents, a few lines each; sharing them would change the
  design-system's module, whose rounding to whole euros needs the parts. The
  confirmation stays inside AccountFormModal: it shares the form's lock, name
  and subtitle, and on its own it would only pass them through. `noop`,
  `pause` and `theSvg` in the stories files are a few lines each, as 08 left
  such helpers.
- **Other heading checks, from step 22.** The Import heading checks of "Reopen
  on the last page" and the Dashboard heading checks of "Start the app" still
  pass on a heading that only contains the word; `exact: true` would make them
  as strict as `openAccounts`.
