# 08 app-shell: refactor plan

## Problem Statement

The app-shell feature is merged: the **App shell** with its **Sidebar** and
**Rail**, PageLayout, the seven empty **Pages**, the App with the **Splash**,
**Today** and the **App version**, the **Loading overlay** and the **Snackbar
host**, the **User settings** from the **Contract** through `main/db/` to the
App, the **Fake bridge** and `setViewport`, the YearTable label check, the
Renovate group topics and the **DevTools MCP**. Part of it is gate files
(`gates/renovate/`, `gates/devtoolsMcp/`, the two hook tests of D5) or
`.claude/` (ticket 24), which no **Refactor step** may change (`CLAUDE.md`,
"Ask first"). Read against `CLAUDE.md`, `docs/conventions.md` and
`docs/ubiquitous-language.md`, the rest shows:

- **Problems flagged in the tickets' Notes.**
  - Ticket 18: no **Story** fails if the **Splash** stays up to about 2,5 s;
    the App's **Stories** only check that it waits at least 1,6 s. Its second
    point, "the shell renders under the splash from the start", was
    superseded by ticket 22 (the shell renders under the **Splash** once
    `settings:read` has settled, Q32), and the `StoredRoute` **Story** now
    checks exactly that: the stored **Page** is found while the **Splash** is
    still up.
  - Ticket 20: the non-string branch of `readUserSettings` has no test, and
    the `startApp` test "ignores what the page sends" passes with any
    handler, because an empty **Database** reads `{}` whatever the request.
    The branch cannot be reached by removing it alone: a `BLOB` value turned
    into a string reads as comma-separated byte numbers, which is no JSON a
    guard accepts. What can be pinned is that a `BLOB` is never decoded.
  - Ticket 21: when SQLite has already rolled a failed write back, the
    `ROLLBACK` in `writeUserSettings` throws and hides the original error.
    Fixing it changes which error the module throws, so it is a bug, not a
    refactor (Out of Scope).
  - Ticket 23: the comment above the final read in "Reopen on the last page"
    says one read is enough, while the test polls.
  - The other Notes list prototype rules left out because they change
    nothing visible, the human's deviation D2, versions and manual checks
    after the merge. `CLAUDE.md` asks for exactly that; they are no findings.
- **The User settings' keys are known in four places.** The `UserSettings`
  type, `isUserSettings` with its private key check, `readUserSettings` (a
  branch per key, `route` with `isRoute`, `sidebarCompact` with an inline
  boolean test) and `writeUserSettings` (an `if` per key). SPEC section 3
  names more stored views to come (the BalanceChart and BalanceTable views),
  and each would have to be added in all four, with the boolean test written
  twice. The **Contract** is the one place that should know each key and its
  guard; the two modules in `main/db/` should only walk it.
- **The shadow probe and the ease curve are copied between stories files.**
  The LoadingOverlay's `computedShadow` and the AppShell's
  `readComputedShadow` are the same probe, the first named as a noun against
  `docs/conventions.md` (Naming), the reason 06 step 85 renamed its noun-named
  story helpers. The Sidebar's and the AppShell's `ease` are the same
  function, line for line, named as a noun too.
- **A term the glossary flags.** "overlay" is reserved for the **Loading
  overlay**; the glossary says the **Sidebar** "covers" the content. The
  AppShell's styles name the **Sidebar**'s layer `Overlay`, and its **Stories**
  say `theOverlay` and `OverlaysTheContent`.
- **No drift in layers or filing.** Every **Layout**, **Component** and
  **Page** sits in its **Layer** folder with its stories file; `layouts/` and
  `pages/` have no barrel (Q21); the App imports only downwards; the three
  `api/` modules each wrap one **Channel**; no shipping module imports
  `test-support/`; `node:sqlite` is used only in `main/db/`. Modules import one
  another by path, as 06 decided.
- **No money math.** Nothing in this feature handles an amount.
- **Design.** Spot checks of AppShell, Sidebar and SnackbarHost against their
  `.dc.html` files found nothing that differs from the prototype beyond the
  left-out rules listed in the tickets' Notes and D2, the human's deviation.

## Solution

Behaviour-preserving moves, one module at a time:

1. Pin what later steps rely on or the Notes found unprotected: a `BLOB`
   value never decoded, `settings:read` ignoring its request, the **Splash**
   closing when its 1,6 s timer runs, and `isUserSettings` refusing keys that
   exist only on `Object.prototype`.
2. Give the **Contract** one guard per **User setting**, keyed by the
   setting's name, and a check for those keys; build `isUserSettings` on it,
   then let `readUserSettings` and `writeUserSettings` walk it instead of
   naming each key.
3. Give the stories two shared helpers in the renderer's `test-support/`, a
   shadow probe and the CSS ease curve, each proved by its own **Story**, and
   use them in the stories files that hold a copy.
4. Rename the **Sidebar**'s layer in the AppShell and its **Stories** away
   from "overlay".
5. Make the comment in "Reopen on the last page" say what the test does.

What the user sees and does stays as the **Stories** and the **End-to-end
tests** pin it. Every **Story** and every test stays green, and no existing
assertion is weakened; the pinning steps only add assertions.

## Commits

Each **Refactor step** is one `refactor:` commit with the step's number and
description. Run `npm run verify` before committing; every step must leave it
green. Steps 05 to 08 change the code behind the **User flow** "Reopen on the
last page" (the **Contract** and `main/db/`), so each of them runs `npm run
verify:full` as well. No step changes code that Stryker mutates
(`packages/domain`, `scripts/`, `gates/`), so no step needs a **Mutation
run**.

- [x] 01 pin a blob row in read user settings
- [x] 02 pin that settings read ignores the request
- [x] 03 pin the splash closing with its timer
- [x] 04 pin prototype keys in is user settings
- [x] 05 add the user setting guards to the contract
- [x] 06 use the setting guards in is user settings
- [x] 07 use the setting guards in read user settings
- [x] 08 use the setting guards in write user settings
- [x] 09 add the shared computed shadow probe
- [x] 10 use the shadow probe in loading overlay stories
- [x] 11 use the shadow probe in the app shell stories
- [x] 12 add the shared ease curve helper
- [x] 13 use the ease helper in the sidebar stories
- [x] 14 use the ease helper in the app shell stories
- [x] 15 rename the sidebar layer in the app shell
- [x] 16 rename the overlay names in app shell stories
- [x] 17 fix the poll comment in reopen last page
- [x] 18 refuse inherited settings in is user settings

### What each step does

Every step that adds an assertion first confirms it fails without the
behaviour it covers: change the code temporarily as the step says, watch the
assertion fail, restore the code, and check that `git status --porcelain`
shows only the step's own files (`CLAUDE.md`, Tests). An assertion that
passes either way is dropped. If a step finds that the current code does not
do what the step says, it stops and reports instead of changing the code: that
is a bug, not a refactor.

**01 pin a blob row in read user settings.** In `readUserSettings`' tests,
store a `BLOB` (an `X'…'` literal, which keeps its type in a `TEXT` column)
under `sidebarCompact` holding the UTF-8 bytes of `true`, and one under
`route` holding the bytes of a valid **Route**'s JSON; beside them a valid
text row of the other key, so the result is not simply empty. Expect both
`BLOB` rows left out. Proof: temporarily decode a `Uint8Array` value with a
`TextDecoder` before parsing; both rows are then read, and the test fails.
Only the test; `readUserSettings` does not change.

**02 pin that settings read ignores the request.** Rewrite the `startApp`
test "ignores what the page sends" so that the **Database** holds a setting
first (stored through the app's own connection, as the test above it does,
for example `sidebarCompact` `false`), then send `settings:read` with a
request that differs from it (`{ sidebarCompact: true }`, and a request
holding a **Route**). Expect the stored settings every time. Proof:
temporarily let the handler answer the request when one is given; the test
fails. Only the test.

**03 pin the splash closing with its timer.** In the App's **Stories**, add
to `SplashAtStart` (or a **Story** beside it) a check that the **Splash**
closes when its 1,6 s timer runs, not later. With `spyOn` from
`storybook/test` on `window.setTimeout`, calling through and restored at the
end of the **Story**, record the moment the callback of the App's timer of
`SPLASH_MS` runs. Assert that exactly one such timer was started and that the
**Splash** is gone within two animation frames after its callback ran
(`settings:read` answers at once in this **Story**, so only the timer holds
the **Splash**). Proof: temporarily set the App's timer to 2500 ms; the
**Story** fails. Keep the existing "at least 1,6 s" assertion. Only
**Stories**; the App does not change.

**04 pin prototype keys in is user settings.** In the **Contract**'s tests,
add to the unknown-key cases of `isUserSettings`: an object with the key
`toString`, one with `constructor`, one with `hasOwnProperty`, and one made by
`JSON.parse` with an own `__proto__` key; each holding `true`. Each is
refused. Proof: temporarily make the private key check accept any key `in` an
object literal of the two keys; the new cases fail. These cases guard steps
05 to 08, which look keys up in an object.

**05 add the user setting guards to the contract.** In the **Contract**, add
`USER_SETTING_GUARDS`: an object from each **User setting**'s key to its
guard, `route` to `isRoute` and `sidebarCompact` to a boolean guard, in that
order, typed so that a key of `UserSettings` missing from it, an extra key, or
a guard of the wrong type fails the type check. Add `isUserSettingKey(key)`,
true only for the object's own keys (`Object.hasOwn`), never for a name on
`Object.prototype`. Tests: each guard accepts and refuses what `isRoute` and
the boolean test accept and refuse today (reuse the existing case tables);
`isUserSettingKey` accepts `route` and `sidebarCompact` and refuses the
unknown keys of step 04 and the existing ones; both are exported by the
package, beside the existing export tests. Nothing uses them yet.

**06 use the setting guards in is user settings.** `isUserSettings` checks
every own key with `isUserSettingKey` and every value that is not `undefined`
with its key's guard from `USER_SETTING_GUARDS`; the private key check goes.
The **Contract**'s tests, step 04's included, stay green unchanged.

**07 use the setting guards in read user settings.** `readUserSettings`
keeps a row when its key passes `isUserSettingKey`, its value is a string, it
parses as JSON and the parsed value passes that key's guard; the branch per
key goes. The `BLOB` case keeps being left out because the value is not a
string. The result is still a plain object (the existing `__proto__` and
`toString` cases check its prototype). Its tests, step 01's included, and the
`startApp` tests stay green unchanged.

**08 use the setting guards in write user settings.** `writeUserSettings`
upserts, in the order of `USER_SETTING_GUARDS`, each key whose value in the
request is not `undefined`; the `if` per key goes. The refusal, the one
transaction and the `ROLLBACK` stay exactly as they are (the `ROLLBACK` bug is
Out of Scope). Its tests and the `startApp` tests stay green unchanged.

**09 add the shared computed shadow probe.** Create the module
`readComputedShadow` in the renderer's `test-support/`, as `readComputedColour`
is built: it returns what Chromium computes as the `box-shadow` of a probe
element for a CSS value, throws on a string that is no shadow, and removes the
probe again, even when reading throws. Its stories file beside it, titled
`Test support/readComputedShadow`, renders an empty frame; its **Play
functions** prove that `--shadow-lg`'s written-out value gives what an element
styled with it computes, that `none` gives `none`, that a string that is no
shadow throws, and that no probe is left in the document. Nothing uses it
yet.

**10 use the shadow probe in loading overlay stories.** Delete the
LoadingOverlay stories' `computedShadow` and import `readComputedShadow`.
Every assertion keeps what it compares.

**11 use the shadow probe in the app shell stories.** Delete the AppShell
stories' own `readComputedShadow` and import the shared one. Every assertion
keeps what it compares.

**12 add the shared ease curve helper.** Create the module
`computeEaseProgress` in the renderer's `test-support/`: for a share of a
transition's time between 0 and 1, how far CSS's `ease`,
`cubic-bezier(0.25, 0.1, 0.25, 1)`, has moved the value; the stories' `ease`,
moved, under a verb-first name. Its stories file, titled `Test
support/computeEaseProgress`, proves that 0 gives 0 and 1 gives 1, and that at
a quarter, a half and three quarters of the time it matches the width of an
element whose width transition (`ease`, 1000 ms, from 0 to 1000 px) is paused
at that time, within 1 px. Nothing uses it yet.

**13 use the ease helper in the sidebar stories.** Delete the Sidebar
stories' `ease` and import `computeEaseProgress`. Every assertion keeps what
it compares.

**14 use the ease helper in the app shell stories.** Delete the AppShell
stories' `ease` and import `computeEaseProgress`. Every assertion keeps what
it compares.

**15 rename the sidebar layer in the app shell.** In the AppShell's styles
and component, rename the styled `Overlay` to `SidebarLayer`, and reword its
comment from "over the content" to the glossary's "covers the content". No
rule changes. The AppShell's **Stories** stay green unchanged.

**16 rename the overlay names in app shell stories.** In the AppShell's
**Stories**, rename `theOverlay` to `theSidebarLayer`, the local `overlay`
variables to `layer`, and the **Story** `OverlaysTheContent` to
`CoversTheContent`, with their comments. Every assertion keeps what it
compares. No other file names that **Story**.

**17 fix the poll comment in reopen last page.** Reword the comment above the
final `settings:read` in "Reopen on the last page": the test reads the stored
**User settings** through the page's own **Bridge** and polls until both
writes have reached the **Database**, before the app is closed. Only the
comment changes; the poll stays.

**18 refuse inherited settings in is user settings.** From the review of the
refactor pull request (Further Notes). First pin, in the **Contract**'s tests,
that `isUserSettings` refuses an object with an inherited invalid `route`
(`Object.create({ route: 'bad' })`), one with an inherited invalid
`sidebarCompact` (`Object.create({ sidebarCompact: 'yes' })`) and one with a
non-enumerable invalid `sidebarCompact` (`1`); these fail on step 06's code.
Then keep the own-key check over `Object.keys(value)` and check each key of
`USER_SETTING_GUARDS` against `(value as Record<string, unknown>)[key]`,
undefined allowed, as the code before step 06 did by destructuring. Every
existing assertion keeps what it compares. Runs `npm run verify:full` as steps
05 to 08 do.

## Decision Document

- **Scope.** The renderer's App, **Layouts**, **Components**, **Pages** and
  their **Stories**; the renderer's `test-support/`; the **Contract**'s User
  settings guards; the settings modules in `main/db/` and the `startApp` test;
  one comment in an **End-to-end test**. No gate file changes (`CLAUDE.md`,
  "Ask first"): not `gates/renovate/`, not `gates/devtoolsMcp/`, not the hook
  tests of D5, not the Vitest, Storybook, Stryker, ESLint, dependency-cruiser,
  Playwright or tsconfig files, not `quality/`, not the npm scripts. Nothing
  under `.claude/` changes.
- **Behaviour.** What the user sees and does stays as the **Stories** and the
  **End-to-end tests** pin it. The **Contract**'s guards accept and refuse the
  same values; `settings:read` answers the same settings for the same rows;
  `settings:write` writes the same rows and refuses the same requests, in one
  transaction. Steps 01 to 04 and the helpers' own **Stories** are the only
  new tests; no existing assertion is removed or loosened.
- **The Contract owns each User setting's key and guard.** One object maps
  each key of `UserSettings` to its guard, typed against `UserSettings` so the
  two cannot drift; a key check beside it accepts only that object's own keys.
  `isUserSettings`, `readUserSettings` and `writeUserSettings` walk it, so a
  later **User setting** is added in the type and in that object only. The
  **Contract** still imports nothing, and the **Main process** still narrows
  every request and every stored value with the **Contract**'s guards (A3,
  A4). The existing `isRoute` and `isPageId` stay exported as they are.
- **Key lookups never reach `Object.prototype`.** Every lookup by a key that
  comes from the page or from the **Database** goes through the own-key check,
  so `toString`, `constructor` or an own `__proto__` key is an unknown key, as
  it is today (steps 01, 04).
- **A `BLOB` value is never decoded.** The settings table's values are JSON
  text; a value of another SQLite type counts as unset, as a value that is no
  JSON does.
- **Shared story helpers live in the renderer's `test-support/`,** one module
  per helper, named verb first, each proved by its own **Story** titled `Test
  support/<name>`, as 06 decided for `readComputedColour` and 08 for
  `setViewport`. Shipping code never imports them (**Layer rule**, enforced).
- **The ease curve is proved against Chromium,** not only against numbers
  written out, so the helper and the browser cannot disagree.
- **Names follow the glossary.** The **Sidebar**'s layer in the AppShell is
  the `SidebarLayer`, and it covers the content; "overlay" stays the
  **Loading overlay**'s. The props `compact`, `sidebarCompact` and
  `onSidebarCompactChange` and the stored key `sidebarCompact` stay as SPEC
  section 3 and the **Database** name them (Further Notes).
- **Commit type.** Every step, the test-only steps included, is a `refactor:`
  commit with its step number, so the **Ticket check** finds it in this plan.

## Testing Decisions

- A good test checks what the user or the caller gets: what Chromium lays out
  and computes for a **Story**, what a **Play function** can click and read,
  the **Accessibility check** in every **Story test**, the rows a settings
  module reads and writes in an in-memory `node:sqlite` **Database**, a
  guard's answer, the **Channel** answers `startApp` wires. It never asserts
  on private helpers or how a module is wired inside. Step 03 observes the
  App's timer through `window.setTimeout` because the duration is the
  behaviour and a real clock cannot pin an upper bound without making the
  **Story** depend on the machine's load.
- Coverage is enough to refactor once steps 01 to 04 are in. The **Contract**
  guards have case tables for every key, value shape and unknown key;
  `readUserSettings` and `writeUserSettings` have tests for every key, every
  invalid value, unknown and prototype keys, `undefined` values, refusal and
  the one transaction; `startApp` has tests for every handler on the opened
  **Database**; the AppShell's, Sidebar's and LoadingOverlay's **Stories**
  read every shadow and every width transition the helpers touch.
- New modules get tests: the **Contract**'s guard object and key check unit
  tests (05); the two story helpers their own **Stories** (09, 12). Renamed
  names get none; their module's **Stories** cover them.
- Prior art: the existing case tables in the **Contract**'s tests (04, 05);
  the `storeSetting` helper in the `startApp` tests (02); `spyOn` on
  `window.matchMedia` in the Accordion's reduced-motion **Story** (03);
  `readComputedColour` and its **Story** (09); the Sidebar's and AppShell's
  width-transition checks, which pause a `CSSTransition` at a time (12).
- Tests stay deterministic, offline and on invented data: fixed story data,
  **Today** 26 Oct 2026, invented account ids, the `setTimeout` spy restored
  at the end of its **Story**.
- `CLAUDE.md` asks to say so: the refactor-loop's agents write both the code
  and its tests.

## Out of Scope

- **The `ROLLBACK` bug** (ticket 21's Note). When SQLite has already rolled
  the transaction back, as a trigger's `RAISE(ROLLBACK, …)` or a full disk
  does, `writeUserSettings`' `ROLLBACK` throws "no transaction is active" and
  the original error is lost. The fix (roll back only while
  `db.isTransaction`) changes which error the module throws, so it needs a
  ticket with a test that fails today: a trigger on the settings table that
  raises `ROLLBACK`, and the original message expected. Steps 05 to 08 leave
  the `ROLLBACK` as it is.
- **Design.** Nothing found differs from the prototype. The prototype rules
  left out in tickets 13, 14 and 17 change nothing visible and are listed in
  their Notes, as `CLAUDE.md` asks; D2 (the main column's `tabIndex`) was set
  by the human.
- **The seven empty Pages** stay as they are, one per **Page id**, until the
  features that fill them (Q24).
- **Money.** No money math in this feature.
- **The same copies in 06's stories.** The Stepper's `computedShadow` and the
  Modal's and Snackbar's `computed` belong to the design-system feature
  (Further Notes).
- **Every gate file and `.claude/`** (Further Notes), and the code of
  features 01 to 07.

## Further Notes

For the human. None of these is a step, because each touches a gate file,
another feature's code, or needs a decision the design log leaves open.

- **06's shadow probes.** After step 09, the Stepper's `computedShadow`
  (noun-named) and the box-shadow half of the Modal's and Snackbar's
  `computed` could use `readComputedShadow`. They are 06's code; say so if a
  follow-up refactor of 06 should take them.
- **`compact` against the glossary's Rail.** The glossary says "say **Rail**"
  for the compact form, yet the Sidebar's `compact`, the AppShell's
  `sidebarCompact` and `onSidebarCompactChange` are SPEC section 3's props and
  `sidebarCompact` is the stored key of a **User setting**. Renaming the props
  would part them from SPEC; renaming the stored key needs a **Migration** of
  the stored rows. Decide whether either should change.
- **Icon and loader sizes as numbers.** The Sidebar's logo (28) and toggle
  icon (16) and the LoadingOverlay's loaders (48, 72) are numeric props, like
  the icon sizes 06's Further Notes left for a decision. They follow whatever
  that decision is.
- **Manual checks after the merge**, from tickets 01 and 02: Renovate PR 16
  (Playwright 1.65, Chromium 159) passes its **Required check** with the
  rewritten YearTable check, and Renovate retitles PR 15 to `chore:
  [supply-chain] update node`. Neither is a refactor.
- **Gate files.** The evidence points at none: the Renovate gate, the
  **DevTools MCP** smoke test and the hook-test timeouts of D5 show no
  duplication or drift this plan would need to change.
- **Considered and left as they are.** `box`, `noop`, `settle` and `viewport`
  in the stories files are one to five lines each and differ in shape
  (`settle` waits on tasks in the App's **Stories** and on frames and
  animations in the AppShell's), as 06 left `box` and `middle`. The three
  `api/` modules are one line each, one per **Channel**, as Q38 asks. The
  two **End-to-end tests** wait for the **Splash** in different places of
  their flow, so one shared wait would not fit both. `formatDay` stays in
  `utils/` until the projection (17) needs month labels (Q33).
- **Step 18, from the review of the refactor pull request.** Step 06 made
  `isUserSettings` read only `Object.entries`, so it now accepts objects it
  refused before: an inherited invalid `route` or `sidebarCompact`, or a
  non-enumerable invalid `sidebarCompact`. The old code destructured both keys
  and so saw them. `writeUserSettings` then reads `request[key]` through the
  prototype and upserts the invalid value instead of throwing. The IPC path
  cannot produce such an object (structured clone), but the exported guard
  can, and the Decision Document promises the guards accept and refuse the
  same values.
