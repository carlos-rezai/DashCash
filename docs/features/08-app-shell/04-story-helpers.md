---
status: done
---
# Shared story helpers: setViewport and the Fake bridge

## Parent PRD

`prd.md`

## What to build

Two helpers in `apps/desktop/src/renderer/test-support/`, each in its own
folder and proved by its own **Story** titled `Test support/<name>`, as
`readComputedColour` is (plan Phase 4; PRD "Shared story helpers",
Implementation Decisions "Shared story helpers"; design log Q20, A5).

- `setViewport/setViewport.ts`: `setViewport(width, height):
  Promise<void>` sizes the story window and resolves once
  `window.innerWidth` and `window.innerHeight` equal the given size. The
  mechanism (Vitest's browser `page.viewport` or Storybook's viewport
  globals) is the builder's, provided the **Story tests** and the
  Storybook UI both still load. Outside Vitest, where `vitest/browser`
  cannot be imported, it returns at once and leaves the window as it is, so
  the **Stories** that call it still render in the Storybook UI. AppShell (ticket 14), SnackbarHost (ticket
  19) and the App use it.
- `fakeBridge/fakeBridge.ts`: `installFakeBridge(handlers): FakeBridge`
  sets `window.dashcash` to a **Bridge** whose `invoke(channel, request)`
  calls the story's handler for that **Channel** with the request:
  - a handler that returns a value or a promise answers with it; a promise
    that never settles keeps the request pending;
  - a handler that throws makes the call reject;
  - a **Channel** without a handler rejects with an error naming the
    **Channel**;
  - `FakeBridge.requests` lists every `{ channel, request }` in the order
    they came;
  - each install replaces the previous one.

  It is typed by the **Contract**'s `ChannelMap` and `DashCashBridge`: a
  handler takes its **Channel**'s request and returns its response.

Neither helper is imported by **Shipping code** (`lint:deps`). Touches no
gate file: a mechanism that needs a change to `vitest.storybook.config.ts`
or `.storybook/` stops the builder, who reports it. The issue-loop's agents
write both the code and its tests (`CLAUDE.md`, Tests).

## Acceptance criteria

- [x] A RED commit adds both helpers' **Stories** and fails on them.
- [x] The `setViewport` **Story** shows `innerWidth` and `innerHeight`
      following two different sizes, one wider and one narrower than
      1200 px.
- [x] The **Fake bridge** **Story** shows an answered request (a value and
      a promise), a pending request, a handler that throws (the call
      rejects), a **Channel** without a handler (the rejection names it),
      the recorded requests in order, and a second install replacing the
      first.
- [x] Neither helper is imported by **Shipping code** (`lint:deps`).
- [x] `npm run verify` is green.

## Blocked by

None — can start immediately.

## User stories addressed

- User stories 16, 17, 18, 68
