---
status: done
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

- [x] No comparison of `outerHTML` or `innerHTML` with a reference is left in
      any **Story**; ticket 06's two exceptions stay.
- [x] `stripIds` is gone, and nothing imports it.
- [x] The comment at `AccountList.stories.tsx:31` says what `ACCENT` is used
      for.
- [x] The Notes record, per changed check, the temporary break and its
      result.
- [x] The reviewer has repeated at least one temporary break, and restored it
      with `git status --porcelain` empty.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `06-compare-nodes-in-components.md` (`copyContents`)

## Notes

The same session wrote the comparisons and proved them. The reviewer made
breaks of their own in the App, Sidebar, AppShell, PageLayout, AccountsPage and
CategoriesPage Stories; each failed at its check and was restored.

- `stripIds`' pattern also cut the value of any attribute ending in `id`, such
  as `data-testid`. `cloneWithoutIds` removes only `id`, so those checks are
  the same or stricter.
- The App's containment check looks among the child nodes of the content
  column, the one element AppShell puts in the main column and where the Page's
  nodes sit. The string check matched at any depth. The local `holdsInRow`
  fails for a reference without child nodes. A Page on top of other content
  still passes, as before: the check asks for containment only.

Per changed check, one temporary break, each made in the Story and restored
afterwards. "Reference" is the hidden element the Story renders for the
comparison.

| Check | Temporary break | Result: the Stories that failed, at that check |
| --- | --- | --- |
| AppShell, the Sidebar | reference Sidebar with one more uncategorised row | `Expanded`, `BelowTheBreakpoint` |
| PageLayout, the PageHeader | reference title with a dot added | `TitleAndSubtitle`, `TitleOnly`, `EmptySubtitle`, `PrimaryActionWithIcon`, `PrimaryActionWithoutIcon`, `ChildrenBelowHeader` |
| Sidebar, the Logo | reference Logo 1 px larger | four at `the full Logo`, two at `the mark` |
| Sidebar, the NavItems | reference label with a dot added | fourteen, `the Dashboard NavItem` |
| Sidebar, the toggle icon | reference chevrons swapped | four at `chevronLeft`, two at `chevronRight` |
| AccountsPage | a `br` added to the reference PageLayout | `Accounts` |
| CategoriesPage | reference content a `br` instead of nothing | `Categories` |
| ComparePage | the same | `Compare` |
| DashboardPage | the same | `Dashboard` |
| ImportPage | the same | `Import` |
| SettingsPage | the same | `Settings` |
| UncategorisedPage | the same | `Uncategorised` |
| App, the Sidebar | reference Sidebar with one uncategorised row | fifteen, with and without the version |
| App, the Splash | reference LoadingOverlay with a title | `SplashAtStart` |
| App, Notifications | reference SnackbarHost with one item | `NotificationsRegion` |
| App, the Page in the main column | a `br` after the reference Page | sixteen, all six Pages the Stories visit |
| App, the Page in the main column | reference without child nodes | the same sixteen |

The App's reference Page is a single node, so no Story reaches the order and
adjacency rules of `holdsInRow`. A throwaway Story, removed afterwards, ran it
on a column of `i`, `b`, `u`: `i b` and `b u` were found; `b i`, `i u`, `u i`
and an empty reference were not.
