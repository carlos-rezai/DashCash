---
status: in-progress
---
# CategoryList on the Categories page

## Parent PRD

`prd.md`

## What to build

The thinnest path from the **Database** to the screen: a fresh app shows the
card with Cash on the Categories **Page** (plan Phase 11; PRD Implementation
Decisions "Renderer data" and "Renderer components"; design log Q27, Q29).

- `features/categories/index.ts` also exports CategoryList.
- `pages/CategoriesPage/`: shows CategoryList under its title and subtitle,
  at the page's width. It still takes no props.
- `App/App/`: mounts `CategoriesProvider` beside `AccountsProvider`, inside
  the `TodayProvider`, around the shell.

Stories that change with it:

- `CategoriesPage.stories.tsx` checks today that the page holds nothing below
  its subtitle; it now installs the sample categories, renders inside a
  `CategoriesProvider` and compares with a PageLayout that holds
  CategoryList, as `AccountsPage.stories.tsx` does.
- `App.stories.tsx`: every **Story** installs one **Fake bridge** that
  answers `categories:list` beside the accounts and settings
  **Channels**, and its reference of the Categories **Page** renders inside a
  `CategoriesProvider`, as its reference of the Accounts **Page** does.

Touches no gate file and nothing under `.claude/`; a step that seems to
need one stops and reports it. The issue-loop's agents write both the code
and its tests (`CLAUDE.md`, Tests).

**RED checks.** Before the RED commit, the RED step runs these four on the
RED state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`

The only findings allowed are those caused by a module or export this
ticket is still to build, or by a part one is still to gain (a parameter, a
prop, a field, a **Channel**; design log I3): the import or part typecheck
cannot find, the untyped values ESLint reports because of it, and
`not-to-unresolvable`. Every other finding is fixed before the commit, and
the RED report lists the ones left.

## Acceptance criteria

- [ ] A RED commit changes the **Stories** (CategoriesPage, App) and fails on
      them; the RED checks pass.
- [ ] CategoriesPage **Story**: the title, the subtitle, then the list below
      it; still no props.
- [ ] App **Stories**: the Categories link shows the page with the list;
      `categories:list` is read once at mount, not again on navigation;
      every existing App **Story** still passes.
- [ ] `npm run verify:full` is green.

## Blocked by

- Blocked by `10-category-list.md`

## User stories addressed

- User stories 1, 11, 12, 63, 65

## Notes

- Left out: the two-column grid of `CategoriesPage.dc.html`. With one card it
  changes nothing visible; it arrives with RuleList (14; design log Q27).
