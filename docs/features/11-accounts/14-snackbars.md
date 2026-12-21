---
status: in-progress
---
# Snackbars provider

## Parent PRD

`prd.md`

## What to build

The app-wide snackbar store, so a failed write can show an error snackbar
through the existing SnackbarHost (Implementation Results D3; SPEC §3
"SnackbarHost": "Store: `notify({key?, tone, title, …})` (same key
replaces), `dismiss(id)`"; `DashCash.dc.html` mounts SnackbarHost once at
the shell). A shared module, so it comes in its own ticket before
`15-create-save.md`, the first ticket that needs it.

- `renderer/hooks/useSnackbars/useSnackbars.tsx`: `SnackbarsProvider({
  children })` and `useSnackbars()`, which returns `{ notify, dismiss,
  dismissKey }`.
  - `notify(item)` takes a `SnackbarItem` without its `id` plus an
    optional `key`, adds it to the stack and returns its id. A `key` equal
    to one already shown replaces that snackbar (store.js `notify`). Ids
    come from a counter (`snackbar-1`, `snackbar-2`, …), never a clock or
    a random number.
  - `dismiss(id)` removes it; an unknown id changes nothing.
  - `dismissKey(key)` removes the snackbar shown with that `key`; a key
    not shown changes nothing (D4: a successful write removes its own
    stale error, even from a modal opened after the failure).
  - The provider renders its children, then the existing SnackbarHost
    with the items and `onDismiss` = `dismiss`. Error and warning
    snackbars stay until dismissed (SPEC); `autoHide` for success
    snackbars is left to the first feature that shows one (23 or 25).
  - `useSnackbars()` outside its provider throws an error naming
    `SnackbarsProvider`, as `useToday` does.
- `App/App/`: mounts `SnackbarsProvider` around the shell, inside
  `TodayProvider` and around `AccountsProvider`, so every **Page** shares
  one stack.
- `useSnackbars.stories.tsx` (titled `Hooks/useSnackbars`, the layer
  pattern of P2) renders a small consumer with buttons that call `notify`
  and `dismiss`.

No new styling: SnackbarHost and Snackbar are used as they are.

Touches no gate file. Before the RED commit,
`node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
<files>` and `npm run typecheck` run clean on the files written. The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [ ] A RED commit adds the `useSnackbars` unit test and the **Stories**
      (provider, App), and fails on them.
- [ ] `useSnackbars()` outside a provider throws an error naming
      `SnackbarsProvider`.
- [ ] Provider **Stories**: `notify` shows an error snackbar with its title
      in the Notifications region; a second `notify` with the same `key`
      replaces it, with another key stacks it; the close button and
      `dismiss` remove it; `dismissKey` removes the snackbar with that key
      and leaves the others; the returned ids are `snackbar-1`, `snackbar-2`;
      the **Accessibility check** passes.
- [ ] App **Story**: the shell renders the Notifications region, empty;
      every existing App **Story** still passes.
- [ ] `npm run verify` is green.

## Blocked by

None — can start immediately.

## User stories addressed

- User stories 61 (the failure snackbar, D3), 65, 67
