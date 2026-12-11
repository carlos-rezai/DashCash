---
status: done
---
# The DevTools MCP, pinned and smoke-tested

## Parent PRD

`prd.md`

## What to build

The **DevTools MCP** is installed and proved to work before the reviewer
relies on it (plan Phase 3; PRD "The DevTools MCP", Implementation
Decisions "DevTools MCP"; design log Q15–Q19).

- `gates/devtoolsMcp/devtoolsMcp.test.ts`, RED first, the folder's only
  file: it starts `node_modules/.bin/chrome-devtools-mcp
  --browser-url=http://127.0.0.1:9222 --no-usage-statistics` with the
  environment variables `CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS=1` and
  `CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS=1`, sends `initialize` and then
  `tools/list` as MCP JSON-RPC over stdio, expects `take_snapshot`,
  `take_screenshot`, `list_console_messages`, `evaluate_script`,
  `navigate_page`, `click` and `resize_page` among the listed tools, and
  ends the process, also when an expectation fails. Listing tools starts no
  browser and needs no network. It resolves the binary from the repository
  root, never through `npx`. RED: the package is not installed.
- The root `package.json` gains `chrome-devtools-mcp` as an exact dev
  dependency (`.npmrc` `save-exact`), the newest release at least 14 days
  old on the day of building (1.14.0, published 2026-11-24, on
  2026-12-09); `package-lock.json` follows.
- `README.md`, the debug-port line (`npm run dev` opens a debug port …):
  it names the **DevTools MCP**, which attaches to that port, run from
  `node_modules/.bin/chrome-devtools-mcp` with `--no-usage-statistics` and
  `CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS` set. `check:docs-drift` passes.
- No `.mcp.json` (Q17), no other new dependency: no router library, no
  `@vitejs/plugin-react` (Q19).

This ticket is the approval to change exactly: the new
`gates/devtoolsMcp/devtoolsMcp.test.ts`, the root `package.json` (the one
dev dependency) and `package-lock.json`. Stop and report instead of
changing anything else that is a gate file: a licence outside the
**License allowlist**, an open **Advisory**, or the smoke test failing
inside Stryker's sandbox (its exclusion list is in
`vitest.stryker.config.ts`, which this ticket does not name). The
issue-loop's agents write both the code and its tests (`CLAUDE.md`,
Tests).

## Acceptance criteria

- [x] A RED commit adds the smoke test and fails on it, because the package
      is not installed.
- [x] `chrome-devtools-mcp` is pinned exactly in the root `package.json`;
      the version and its publish date are in the Notes; every licence the
      lockfile gains is listed in the Notes and on the **License
      allowlist**; `check:licenses` and `check:audit` pass.
- [x] The smoke test passes, starts no browser, uses no network, leaves no
      process behind and never calls `npx`.
- [x] No `.mcp.json` and no other new dependency.
- [x] The README's debug-port line names the **DevTools MCP**, its binary
      in `node_modules/.bin` and both switches that keep usage statistics
      and update checks off.
- [x] `npm run verify` is green.

## Notes

- Pinned `chrome-devtools-mcp` 1.14.0, published 2026-11-24 (the newest
  release at least 14 days old on 2026-12-09; 1.15.0 followed on
  2026-12-02).
- The lockfile gains one entry, `chrome-devtools-mcp`, licence Apache-2.0,
  which is already on the **License allowlist**. Its peer dependencies
  (`@blackwell-systems/gcf`, `@toon-format/toon`) are optional and not
  installed.

## Blocked by

None — can start immediately.

## User stories addressed

- User stories 12, 13, 14, 15
- User stories 67, 68 (gate file named; same agents write code and tests)
