---
status: done
---
# LoadingOverlay

## Parent PRD

`prd.md`

## What to build

The LoadingOverlay **Component**, 1:1 with `LoadingOverlay.dc.html` and
SPEC (Loaders) (plan Phase 16; PRD "LoadingOverlay and Splash",
Implementation Decisions "Layouts and components"; design log Q23, Q29),
in `renderer/components/LoadingOverlay/` with `LoadingOverlay.tsx`,
`LoadingOverlay.styles.ts` and `LoadingOverlay.stories.tsx` (titled
`Components/LoadingOverlay`), exported from `components/index.ts`.

- Props: `open: boolean`, `variant?: 'overlay' | 'splash'` (default
  `overlay`), `title?: string`, `message?: string`.
- Nothing renders while `open` is false.
- `splash`: a full-screen ground (z `theme.zIndex.splash`, 80) with the
  72 px draw Loader, the "DashCash" wordmark (heading font, 28 px, weight
  600, the prototype's letter spacing) and the title (13 px, muted),
  falling back to "Opening your accounts…".
- `overlay`: the backdrop (z `theme.zIndex.loadingOverlay`, 70) holding a
  centred raised panel with the card border and `--shadow-lg`: the 48 px
  draw Loader, the title (14 px), falling back to "Working…", and the
  message (12 px, faint) when one is given.
- Both are `role="status"` named by their title; the Loader's `delay` is
  0. An empty title or message counts as absent: an empty title shows the
  fallback, an empty message renders no message element.

Every value comes from the **Theme**: reuse an existing token first; a
value the **Theme** lacks is added with a comment naming
`LoadingOverlay.dc.html`. Touches no gate file. The issue-loop's agents
write both the code and its tests (`CLAUDE.md`, Tests).

## Acceptance criteria

- [x] A RED commit adds the **Stories** and fails on them.
- [x] **Stories**: closed (nothing rendered); overlay with and without
      message; overlay with a given title and with the fallback; splash
      with the fallback and with a given title; an empty title showing the
      fallback; an empty message leaving no message element; each announced
      as a status named by its title.
- [x] Every value comes from the **Theme**; every prop and style rule has a
      **Story** that fails without it; a prototype rule that changes nothing
      visible is left out and listed in the Notes.
- [x] `npm run verify` is green.

## Notes

Prototype rules left out because they change nothing visible in any state
the app can reach:

- The Loader's wrapper (`width`/`height` 72 px or 48 px, `display: grid`,
  `place-items: center`): the Loader is already a box of that size, centred
  by the column's `align-items`, so the wrapper only repeats it.
- `box-sizing`: `GlobalStyle` sets it on every element.

## Blocked by

- Blocked by `01-year-table-label-check.md` (the convention its
  **Stories** follow)

## User stories addressed

- User stories 44 (the splash variant), 46, 47, 48, 68
