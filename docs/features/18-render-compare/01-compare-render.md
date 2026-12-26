---
status: done
---
# A rendered comparison of prototype and Story

## What to build

The reviewer compares a **Story**, as Storybook shows it, with the prototype's
source, because nothing renders the prototype next to it (17 ticket 01). This
ticket adds the script that does: a **Render comparison**.

`npm run compare:render -- <prototype file> <story id> <width>`, for example
`npm run compare:render -- RuleList.dc.html features-rulelist--thirteen-rules 900`:

- serves `docs/design/prototype/` over a short-lived HTTP server on a free port
  of 127.0.0.1, since `docs/design/README.md` asks for a web server,
- opens the prototype file there, and the **Story** at
  `<Storybook>/iframe.html?id=<id>&viewMode=story`, in Playwright's installed
  headless Chromium, both at the given width,
- saves one full-page screenshot of each to a new temporary folder outside the
  repository, the **Story**'s once its **Play function** has finished, and
  prints both paths,
- takes the **Story**'s picture without the padding of Storybook's frame, which
  the prototype does not have,
- closes the browser and the server, also after a failure.

Storybook is `http://127.0.0.1:6006`, unless `DASHCASH_STORYBOOK_URL` names
another address.

It fails with exit code 1 and a clear message when Storybook is unreachable, the
prototype file is missing or lies outside the prototype folder, the story id is
unknown, the width is no positive whole number, the prototype renders nothing,
or Storybook shows its error page instead of the **Story**.

### Offline

The prototype loads React 18.3.1 from unpkg and Barlow from Google Fonts; without
them it is a blank page. The script answers those requests itself:

- React from `docs/design/vendor/`: the two files from unpkg, their content
  unchanged, with React's MIT license file. The prototype's own integrity hashes
  still check them. Their names end in `.txt`: Stryker adds a line to every
  `.js` file in its sandbox, and the hashes then refuse them.
- The fonts from the installed `@fontsource` packages, which the app uses too.

The prototype itself stays unchanged. A request to any other address is refused,
and the comparison fails and names it, instead of showing a prototype that lacks
something.

### The real test runs in verify:full only

The test against a real **Story** and prototype needs a Storybook. Neither
**Verify** nor CI builds a static one: `test:stories` renders the **Stories**
through Vitest. So, as decided for this ticket, the test starts no dev server
and is no part of **Verify**. It is `e2e/compare-render.spec.ts`, which
`verify:full` runs through `test:e2e`: it builds a static Storybook into a
temporary folder, serves that and runs the script against it.

It is not an **End-to-end test** of a **User flow**. It lives in `e2e/` because
that is the only part of `verify:full` beyond **Verify** that runs tests, and
the `verify:full` script stays as it is. Stryker runs only Vitest tests, so
`vitest.stryker.config.ts` needs no exclusion.

### Gate files

This ticket approves, for this ticket only:

- `package.json`: the one script `compare:render`.
- `docs/quality-gates.md`: the renumbering only. A later review added one
  correction, which the owner approved for that fix only: its Playwright layer
  now says that the Render comparison's test lives in `e2e/` too.
- `.prettierignore` and `eslint.config.js`: an ignore entry for exactly
  `docs/design/vendor/`, only if a check trips over the vendored files.
- `vitest.stryker.config.ts`: excluding the real test, only if it cannot run in
  Stryker's sandbox.

It approves nothing under `.claude/`: the human changes the reviewer agent and
the feature-pipeline skill by hand, after the review.

## Acceptance criteria

- [x] The script saves a full-page screenshot of the prototype and one of the
      **Story**, both at the given width, outside the repository, and prints
      both paths.
- [x] It fails with a clear message for an unreachable Storybook, a missing
      prototype file, a file outside the prototype folder, an unknown story id,
      a wrong width, a prototype that renders nothing and a **Story** that
      throws.
- [x] The browser and the server are closed after a success and after a failure.
- [x] The prototype renders without network, with React and Barlow; a request to
      any other address fails the comparison and is named.
- [x] `DASHCASH_STORYBOOK_URL` names another Storybook.
- [x] A test against a real **Story** and prototype proves both screenshots show
      content, not a blank or error page. It runs in `verify:full`.
- [x] The planned features from csv-import on are 19 to 31 in
      `docs/feature-checklist.md`, `README.md`, `docs/quality-gates.md` and
      `docs/ubiquitous-language.md`.
- [x] `npm run verify:full` is green.

## Blocked by

None — can start immediately.

## Notes

- A component's prototype file opens in one state, that of its default props.
  For another state, compare with the page file that shows that state, or else
  with the prototype's source: the picture of `Component Inventory.dc.html` is
  too tall to read.
- `SnackbarHost.dc.html` shows nothing at its default props, so it always fails
  as a prototype that renders nothing.
- Of the approved gate files only `package.json` and `docs/quality-gates.md`
  changed. ESLint and Prettier already ignore `docs/design/`, and Stryker's
  sandbox runs every Vitest test of this ticket. The owner-approved correction
  under Gate files changed `docs/quality-gates.md` once more.
- A later review found the **Story** 32px narrower than the prototype:
  Storybook pads every **Story** whose layout is not fullscreen by 16px, so its
  text wrapped elsewhere. The script removes that padding before the **Story**
  renders, so the **Play function** already runs at the final width; padding the
  **Story** renders itself stays.
- What runs in a page is text in the script, not a function: Stryker instruments
  functions with helpers no page has.
- A Mutation run of the three new modules scores 84.76 % (threshold 83). The
  blocks that close the browser and the server survive there, since their tests
  run the script as a process of its own, which must end by itself.
- Chromium's exit, 30 ms alone, took up to 17 s while the other test files
  loaded the machine, and failed one full run after RED. So `readImage` decodes
  the PNG itself instead of opening a browser, and the browser tests have limits
  above the 30 s after which Playwright ends a browser. The test of `readImage`
  itself was rewritten with it, on a harder image: the box is still counted
  exactly, the white pixels, 1150 exactly in the RED commit, now as at least 600. In the
  other test files no assertion of the RED commit changed.
- The first review found that a **Story** whose file does not load was reported
  as never finishing, after 30 s; it now fails at once with Storybook's message.
- CI's first run failed on the real prototype: Chromium on Linux hovers what
  lies in the top left corner without pointer movement, so the Button was
  photographed hovered. The script now moves the pointer out of the page and
  waits for running transitions before each screenshot. Only a run on Linux
  proves this: on Windows the tests pass either way.
- The same agent wrote the code and its tests.
