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

The store and its host are split (Implementation Results D6): `hooks/`
may not import `components/`, so the store imports nothing from the
ladder (tokens → … → pages) and `App/` renders SnackbarHost from it.

- `renderer/hooks/useSnackbars/useSnackbars.tsx`: `SnackbarsProvider({
  children })` and `useSnackbars()`, which returns `{ items, notify,
  dismiss, dismissKey }`. It imports nothing from `primitives/`,
  `components/`, `features/`, `layouts/` or `pages/`; the `SnackbarItem`
  shape it needs is its own type, matching SnackbarHost's `items`.
  - `items` is the stack, oldest first, each with its `id`.
  - `notify(item)` takes a `SnackbarItem` without its `id` plus an
    optional `key`, adds it to the stack and returns its id. A `key` equal
    to one already shown replaces that snackbar (store.js `notify`). Ids
    come from a counter (`snackbar-1`, `snackbar-2`, …), never a clock or
    a random number.
  - `dismiss(id)` removes it; an unknown id changes nothing.
  - `dismissKey(key)` removes the snackbar shown with that `key`; a key
    not shown changes nothing (D4: a successful write removes its own
    stale error, even from a modal opened after the failure).
  - The provider renders only its children; it renders no SnackbarHost.
    Error and warning snackbars stay until dismissed (SPEC); `autoHide`
    for success snackbars is left to the first feature that shows one (23
    or 25).
  - `useSnackbars()` outside its provider throws an error naming
    `SnackbarsProvider`, as `useToday` does.
- `App/AppSnackbars/AppSnackbars.tsx`: renders the existing SnackbarHost
  with `useSnackbars()`'s `items` and `onDismiss` = `dismiss`.
- `App/App/`: mounts `SnackbarsProvider` inside the `ThemeProvider`,
  around the LoadingOverlay, `AppSnackbars` and the shell, so every
  **Page** shares one stack. `AppSnackbars` comes right after the
  LoadingOverlay, as `DashCash.dc.html` mounts SnackbarHost. Stacking
  follows the existing `zIndex` tokens: snackbars above any Modal, under
  the loading overlay and the splash.
- `useSnackbars.stories.tsx` (titled `Hooks/useSnackbars`, the layer
  pattern of P2) renders a small consumer with buttons that call `notify`,
  `dismiss` and `dismissKey` and lists `items` as plain text (id, key,
  tone, title). It imports nothing from `components/` or above.
- `AppSnackbars.stories.tsx` (titled `App/AppSnackbars`) renders
  `AppSnackbars` inside a `SnackbarsProvider` with a story consumer that
  calls `notify`: the host's rendering is tested there and through App.

No new styling: SnackbarHost and Snackbar are used as they are.

Touches no gate file. Before the RED commit,
`node_modules/.bin/prettier --check <files>`, `node_modules/.bin/eslint
<files>`, `npm run typecheck` and `npm run lint:deps` run clean on the
files written (lint:deps may report only the missing modules the RED
tests import). The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [x] A RED commit adds the `useSnackbars` unit test and the **Stories**
      (store, AppSnackbars, App), and fails on them.
- [x] `useSnackbars()` outside a provider throws an error naming
      `SnackbarsProvider`.
- [x] Store **Stories** (no import from `components/` or above): `notify`
      adds an item; a second `notify` with the same `key` replaces it, with
      another key stacks it; `dismiss` removes it; `dismissKey` removes the
      item with that key and leaves the others; the returned ids are
      `snackbar-1`, `snackbar-2`; the **Accessibility check** passes.
- [x] AppSnackbars **Stories**: `notify` shows an error snackbar with its
      title in the Notifications region; its close button removes it; the
      **Accessibility check** passes.
- [x] App **Story**: the App renders the Notifications region, empty;
      every existing App **Story** still passes.
- [x] `npm run lint:deps` passes.
- [x] `npm run verify` is green.

## Notes

- The store's `SnackbarItem` leaves out `icon` and `actionIcon`, which
  SnackbarHost's `items` have: both are typed `IconName` from `primitives/`,
  and `hooks/` may not import `primitives/` (D6). No ticket of this feature
  needs them. A later ticket that shows an icon snackbar must decide how
  the store carries icon names.

## Blocked by

None — can start immediately.

## User stories addressed

- User stories 61 (the failure snackbar, D3), 65, 67
