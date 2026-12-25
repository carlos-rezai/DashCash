# 16 rules: refactor plan

## Problem Statement

The rules feature is merged: the **Merchant** normalisation and the **Rules** in
the domain, the `rules:` **Channels** from the **Contract** through `main/db/` to
the categories provider, RuleList with RuleFormModal on the Categories **Page**,
and two **End-to-end tests**. Read against `CLAUDE.md`, `docs/conventions.md` and
`docs/ubiquitous-language.md`, with the Notes of the tickets and the design log's
Implementation Results, it shows:

- **The provider list stands twice.** The App nests its providers by hand, and
  its **Stories** nest them again, by hand and per **Page**, around the hidden
  copy they compare with. A new provider can be missing in the second list. This
  is the design log's point R1.
- **Copied test helpers.** `findRuleRows` stands in both rule specs, line for
  line. In the **Stories** of this feature, the held answer, the wait for two
  frames, the check of a resting colour and the check of a text at the right of
  its cell are the same in two or three files.
- **One count cell, two names.** The muted count cell is `RuleCountCell` in
  CategoryList and `HitsCell` in RuleList, with the same rules.
- **Checks for names that are gone.** Two **Stories** of the table styles still
  check that the **Theme** lacks two old **Token** names.
- **Options selected by name.** Older **Stories** pass an option's name to
  `selectOptions`, which compares it with the option's HTML and misses `&`.
  `docs/conventions.md` now asks for the option element.
- **A gap in the tests.** No **Story** looks at the list while an edit is being
  saved. A list that showed the change too early would pass them all (tried).
- **A different import.** The styles of RuleFormModal import the default export
  of styled-components; every other styles file imports `styled` by name.
- **No drift in layers, filing, terms or money.** Every module sits in its
  **Layer** and folder, `node:sqlite` stays in `main/db/`, matching is in the
  domain, and the feature has no money math.

## Solution

Small moves, one at a time:

1. Tidy the import, the spec helper, the count cell and the two stale checks.
2. Add the missing **Story** for the list during a save.
3. Select every option by its element, through one shared helper.
4. Give the **Stories** of this feature one copy of each larger helper.
5. Put the App's providers in one component, and let the hidden copies use it.

Every step preserves behaviour: what the user sees and does stays as it is.
Two groups of existing tests change, both approved by the human: step 04 removes
two assertions, and steps 07 to 09 change how an option is selected.

## Commits

Each **Refactor step** is one `refactor:` commit with the step's number and
description. Run `npm run verify` before committing; every step must leave it
green. Steps 02, 03 and 14 change an **End-to-end test** or the code behind a
**User flow**, so they run `npm run verify:full` instead, which includes it. No
step changes code that Stryker mutates (`packages/domain`, `scripts/`, `gates/`),
so no step needs a **Mutation run**.

- [x] 01 import styled by name in the rule form
- [x] 02 share the rule row lookup in e2e tests
- [x] 03 share the muted count cell of both lists
- [x] 04 drop the old token names from table stories
- [x] 05 check the list stays unchanged during a save
- [x] 06 share the choice of an option in stories
- [x] 07 choose options by element in category stories
- [x] 08 choose options by element in account form
- [x] 09 choose options by element in older stories
- [x] 10 share the held answer in provider stories
- [x] 11 share the two frame wait in the stories
- [x] 12 share the resting colour check in stories
- [x] 13 share the check of text at the right
- [ ] 14 put the app's providers in one component
- [ ] 15 give the page copies the app's providers

### What each step does

Every step that adds an assertion or moves one into a helper first confirms that
it still fails without what it covers: change the code temporarily as the step's
"Proof" says, watch the assertion fail, restore the code, and check that `git
status --porcelain` shows only the step's own files (`CLAUDE.md`, Tests). An
assertion that passes either way is dropped. If a step finds that the current
code does not do what the step says, it stops and reports.

"Assertions unchanged" below means: the same checks with the same expected
values and messages; only where the helper lives changes. Line numbers are those
of the merge commit of PR 38; find the call by its **Story** if they have moved.

**01 import styled by name in the rule form.** In `RuleFormModal.styles.ts`,
`import { styled } from 'styled-components'`, as in every other styles file.
Nothing else.

**02 share the rule row lookup in e2e tests.** Create the module `findRuleRows` in
`e2e/test-support/`, with the body and the comment it has in `delete-rule.spec.ts`
and `edit-rule.spec.ts`: the rows whose pattern cell reads exactly this. Both
specs import it and drop their copy and any type import left unused. Do not merge
it with `findCategoryRows` (see the Decision Document). Assertions unchanged.
Proof: temporarily let the helper look for another pattern; both specs fail.

**03 share the muted count cell of both lists.** Add `MutedCountCell` to
`styles/table`, below `CountCell`: a `CountCell` in the muted text colour. It
replaces `RuleCountCell` in CategoryList (the rule count) and `HitsCell` in
RuleList (the hits); both go from their styles files. CategoryList's transaction
count stays a plain `CountCell`. Add a **Story** beside `CountCells`: a muted
count cell has the muted colour at rest, read inside the sample's resting frame,
and its text at the right. Both lists' own checks of the resting colours stay
unchanged. Proof: temporarily remove the colour; the new **Story** and the
resting colour **Stories** of both lists fail.

**04 drop the old token names from table stories.** In `table.stories.tsx`, remove
the two assertions with the message "the old name": the one on
`categoryListActionsWidth` in `ActionsHead` and the one on
`categoryListActionsGap` in `ActionsRow`. Everything else in both **Stories**
stays, the checks of the present **Tokens** included. The human approved this
removal (see the Decision Document).

**05 check the list stays unchanged during a save.** One new **Story** in
`RuleList.stories.tsx`, before `CancellingTheForm`, from the helpers already
there. The **Fake bridge** holds `rules:update` (`pending`, as in
`LateSaveKeepsTheNextForm`). Then:

1. Take `copyShown`, open the DB VERTRIEB rule, `fillEdited`, press *Save*.
2. Wait until one `rules:update` was sent, then `waitTwoFrames`.
3. `expectUnchanged` with the message "while the save is pending": every row, the
   title and the category counts.
4. Release `rules:update`, `expectNoForm`, `expectEditedInPlace`.

It passes against the current code. Proof: in the categories provider, temporarily
put the update into the rules it hands out before the write is stored; this
**Story** must fail. Tried before this plan was written: among the **Stories** of
the categories feature and the Categories **Page**, only this one failed.

**06 share the choice of an option in stories.** Create the module `chooseOption`
in the renderer's `test-support/`: `chooseOption(select, name)` finds the option
with `within(select).getByRole('option', { name })` and passes that element to
`userEvent.selectOptions`. Its small stories file (title
`Test support/chooseOption`) proves that it chooses "Phone & internet" from a
native select. The helper `choose` in the **Stories** of RuleFormModal and of
RuleList keeps its signature and calls it. Assertions unchanged. Proof:
temporarily pass the name instead of the element; the new **Story** fails.

**07 choose options by element in category stories.** Use `chooseOption` in:

- `CategoryList.stories.tsx`: `mergeInto` (394), `CancellingMerge` (1402),
  `MergingKeepsRename` (1512), `SavingKeepsMerge` (1538) and
  `LateMergeKeepsTheNextMerge` (1619, 1630).
- `CategoryMergeModal.stories.tsx`: `DeleteNeedsAReplacement` (660), which picks
  the placeholder again.

The three other calls in `CategoryMergeModal.stories.tsx` (385, 396, 636) pass an
option's value, its id, not its name. The rule is about names; they stay.
Assertions unchanged.

**08 choose options by element in account form.** Use `chooseOption` for every
`selectOptions` in `AccountFormModal.stories.tsx`: 861, 889, 914, 947, 1128, 1145,
1294, 1373, 1494, 1523, 1593, 1597, 1626, 1897 and 2262. Afterwards the file has
no `selectOptions` left. Assertions unchanged.

**09 choose options by element in older stories.** Use `chooseOption` in
`AccountList.stories.tsx` (851) and in `Choosing` of `Select.stories.tsx` (536).
Afterwards a search for `selectOptions(` in the renderer finds only the helper and
the three calls by value of step 07. Assertions unchanged.

**10 share the held answer in provider stories.** Create the module `holdAnswer`
in the renderer's `test-support/`, with the type `Hold`, as the **Stories** of
`useCategories` and `useRules` both have them: a promise and the function that
resolves it. Its small stories file proves that the promise is still waiting
before the release and settled after it. Both files import it. Assertions
unchanged. Proof: temporarily let `release` do nothing; the new **Story** fails.

**11 share the two frame wait in the stories.** Create the module `waitTwoFrames`
in the renderer's `test-support/`, with its comment, as the **Stories** of
CategoryList, RuleList and CategoriesPage have it; the three import it. Its small
stories file proves that two animation frames have run when it resolves. The same
copies in the **Stories** of the App and of AccountList are not this feature's
code and stay (Further Notes). Assertions unchanged. Proof: temporarily wait for
one frame; the new **Story** fails.

**12 share the resting colour check in stories.** Create the module
`expectRestingColour` in the renderer's `test-support/`, built on
`readComputedColour`, as the **Stories** of CategoryList and RuleList both have
it: the element with this text is not hovered and has this colour. Its small
stories file proves that it passes for the right colour and rejects for another,
inside a container with `pointer-events: none` (`docs/conventions.md`). Both files
import it. Assertions unchanged.

**13 share the check of text at the right.** Create the module
`expectTextAtRight` in the renderer's `test-support/`: the check both lists'
**Stories** have, with the cell's padding as a second argument, since each file
measures against its own literal. Where those files also use `textBox` for other
checks, move it to a module `readTextBox` beside it and let both use that. Small
stories files prove that the check passes for a cell with its text at the right
and rejects for one at the left, and that the box is the text's, not the
element's. `box`, `middleY` and `swatchOf` stay. The table styles' **Stories**
have a check for both sides and keep it. Assertions unchanged.

**14 put the app's providers in one component.** Create `AppProviders` in the
renderer's `App/`, with the props `today` and `children`. It nests, from the
outside, SnackbarsProvider, TodayProvider, AccountsProvider and
CategoriesProvider. The App renders the LoadingOverlay first, outside it, and,
once the **User settings** have been read or have failed, `AppProviders` around
AppSnackbars and AppShell. ThemeProvider and GlobalStyle stay in the App.

Keep the condition on the **User settings** outside `AppProviders`: the two data
providers read at mount, and `SplashWhileSettingsPending` checks that nothing but
`app:info` and `settings:read` is asked before. The empty Notifications region
therefore mounts with the shell, not before it; nothing can notify until then, so
the user sees and hears the same. The App's **Stories** and AppSnackbars' stay
unchanged and green. No stories file of its own: the App's **Stories** cover it.
Proof: temporarily leave CategoriesProvider out; **Stories** of the App fail.

**15 give the page copies the app's providers.** Only `App.stories.tsx`. Remove
`withPageProviders`. The hidden copy of the **Page** becomes a small component in
the file, `ReferencePage`, which renders `AppProviders` with `TODAY` around the
**Page**, the same for all seven, so no list of providers is left there.

It must not mount with the story. Its providers read at mount, and
`AccountsPageShowsCards`, `CategoriesPageShowsList` and
`SplashWhileSettingsPending` count the App's own requests exactly. So it renders
nothing until `expectShows` asks for it, and `expectShows` then compares inside a
`waitFor`, since the copy has its own reads to wait for. Say why in its comment.
No request check and no other assertion changes; the comparison keeps its
message. Proof: temporarily let the copy show another **Page**; the **Stories**
that call `expectShows` fail. Then temporarily never mount the copy; they fail
too, since an empty reference never counts as equal.

*Tried before this plan was written*, with the code reverted afterwards: with
steps 14 and 15 in place, all 23 **Stories** in `App/` passed, and ESLint, the
renderer's type check and `lint:deps` on `apps` were clean. The trial kept the
copy's switch in a `useState` and set a function of the file from a `useEffect`,
which `expectShows` calls.

## Decision Document

- **Approved by the human: two assertions are removed.** Step 04 removes the
  checks that the **Theme** lacks two old **Token** names. They guarded a rename
  that is done; the names exist nowhere any more, and the checks of the present
  **Tokens** stay. This is not a weakened test.
- **Approved by the human: existing tests select options another way.** Steps 07
  to 09 change the call that selects an option in older **Stories**, some of them
  of the accounts feature and of the design system. No expected value changes.
- **Scope.** The rules feature's modules, **Stories** and specs, and beyond them
  only what the human listed: the App's providers and its **Stories**, the table
  styles, and the older **Stories** that select an option. No gate file and
  nothing under `.claude/` changes (`CLAUDE.md`, "Ask first").
- **One component for the providers, not a list or a helper for tests.** Then the
  **Stories** use the code the App ships, and a new provider is in both at once.
  It lives in the App **Layer**, the only one that knows every feature.
- **`AppProviders` holds only what a Page may read.** The **Theme** stays outside,
  because Storybook gives every **Story** the **Theme** already. The Splash stays
  outside, because it shows before the **User settings** are read.
- **All seven copies get all providers,** though most **Pages** need none. A
  choice per **Page** is the hand-written list again.
- **Two row lookups stay two.** `findRuleRows` and `findCategoryRows` have the
  same body today. One finds a **Rule** by its pattern, the other a **Category** by
  its name; each changes with its own table.
- **The shared count cell is a table style,** beside the count cell it builds on.
- **No interface that ships changes** but the App's inside: the props of the
  **Feature components**, the state of `useCategories` and `useRules`, the
  **Channels**, the **Database** schema and the domain stay as they are.
- **Shared story helpers live in the renderer's `test-support/`,** one module
  each, verb first, each proved by its own **Story**, as 13 decided. The helper
  for **End-to-end tests** has no test of its own; the specs check it.
- **Commit type.** Every step is a `refactor:` commit with its step number, those
  that touch only tests included, so the **Ticket check** finds it in this plan.
- **No new domain term,** so the glossary does not change.

## Testing Decisions

- A good test checks what the user or the caller gets: what a **Play function**
  can click, press and read, and the requests the **Fake bridge** received. It
  never asserts on how a module is wired inside.
- Coverage is enough to refactor, with one gap, which step 05 closes. The App's
  **Stories** cover every **Page**, the Splash, the order of the first requests
  and the shell; both lists have **Stories** for their colours, places, forms and
  each write.
- New tests: the muted count cell (03), the list during a save (05) and the shared
  story helpers (06, 10 to 13).
- Prior art: `findCategoryRows` (02); `CountCells` (03);
  `SecondDeletePressWhilePending` and `LateSaveKeepsTheNextForm` (05);
  `waitForSnackbars` and `readComputedColour` with their **Stories** (06, 10 to
  13).
- Tests stay deterministic, offline and on invented data.
- `CLAUDE.md` asks to say so: the refactor-loop's agents write both the code and
  its tests.

## Out of Scope

- **Known gap: a hidden row forgets its pending delete.** A rule's row that the
  search or the filter hides while its delete is pending comes back without its
  guard, and a second press sends a second, harmless `rules:delete`. By the
  human's decision in ticket 33 it is not fixed; no **Story** covers it.
- **Design.** A read of `RuleList.dc.html` and `CategoriesPage.dc.html` against
  RuleList, RuleFormModal and CategoriesPage found no difference beyond the design
  log's assumptions and the rules left out in the tickets' Notes, so there is no
  design bug to list. This was a read of the sources, not a comparison on screen.
- **`normaliseMerchant` on very long texts.** It is quadratic in the number of
  legal suffixes (ticket 34: 100,000 characters take about 10 s). Bank texts are
  far shorter.
- **Code of other features,** except where a step names it.
- **Every gate file and `.claude/`.** The evidence points at none.

## Further Notes

For the human. None of these is a step.

- **No test covers "in the same transaction".** Ticket 21's Notes say that no test
  shows that a merge moves the rules in the same transaction as it deletes the
  category. A test needs a write that fails in between; decide whether it is worth
  a ticket.
- **Three calls still select by value.** `CategoryMergeModal.stories.tsx` passes an
  id to `selectOptions` in three places. An id has no `&`, and neither ticket 27's
  list nor the convention's reason covers them.
- **Copies left in other features.** `waitTwoFrames` stays in the **Stories** of
  the App and of AccountList; they can use step 11's module when next touched.
- **The accounts provider** writes "send, then re-read" three times; the
  categories provider has it once. It is the accounts feature's code.
- **Considered and left as they are.** The line above each list has the same two
  rules in both styles files; `box`, `middleY`, `swatchOf`, `pause` and
  `countRequests` are a few lines each, as 13 left such helpers. The
  **Contract**'s guards each begin with the same check for a plain object.
- **Story tests can time out on a machine short on memory.** In step 04 the first
  `npm run verify` run failed 14 **Stories** in 12 files; the failures read in the
  end of its output were 15 s timeouts in the categories feature. A second run of
  the same tree passed all 883.
- **No Story keeps the hover check of `expectRestingColour`.** Its **Stories**
  cover the colour check, as step 12 asks. A temporary real hover showed in step 12
  that the hover check fails on a hovered element.
