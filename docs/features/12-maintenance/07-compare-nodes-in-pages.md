---
status: open
---
# Layout, page and App stories compare with isEqualNode

## What to build

The rest of ticket 06, under the same rules: no check becomes weaker,
`cloneWithoutIds` only where ids were stripped before, and a missing
reference fails.

- `layouts/`: AppShell, PageLayout and Sidebar.
- `pages/`: CategoriesPage, ComparePage, DashboardPage, ImportPage,
  SettingsPage and UncategorisedPage compare contents through `copyContents`
  from `test-support/`. AccountsPage drops its local `copyContents` for the
  shared one, called on `cloneWithoutIds` of each element, so its check stays
  the same.
- `App/App/App.stories.tsx`: `sameMarkup` compares `cloneWithoutIds` of both
  elements, without the detour through a template. The check that the main
  column contains the **Page** compares nodes too: the reference's child nodes
  appear in the main column, equal and in order, next to each other.
- `test-support/stripIds/` is removed with its **Story**, once a search shows
  no use left.
- `features/accounts/AccountList/AccountList.stories.tsx`, line 31: the
  comment on `ACCENT` still says it is the focus ring's colour too. The ring
  is checked by `expectFocusRing` since 11-accounts' refactor step 09, so the
  comment names only the tile's border under the pointer. Confirm with a
  search that `ACCENT` has no other use.

As in ticket 06 there is no RED commit; each changed check is proven by a
temporary break. No shipping code and no gate file changes.

## Acceptance criteria

- [ ] No comparison of `outerHTML` or `innerHTML` with a reference is left in
      any **Story**; ticket 06's two exceptions stay.
- [ ] `stripIds` is gone, and nothing imports it.
- [ ] The comment at `AccountList.stories.tsx:31` says what `ACCENT` is used
      for.
- [ ] The Notes record, per changed check, the temporary break and its
      result.
- [ ] The reviewer has repeated at least one temporary break, and restored it
      with `git status --porcelain` empty.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `06-compare-nodes-in-components.md` (`copyContents`)
