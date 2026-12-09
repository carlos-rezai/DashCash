---
status: in-progress
---
# DashboardPage and Today

## Parent PRD

`prd.md`

## What to build

The first **Page**, and **Today** with its label (plan Phase 6; PRD
"Empty pages and Today", Implementation Decisions "Pages" and "Today";
design log Q24, Q33, A2).

- `renderer/hooks/useToday/useToday.ts` (with `useToday.test.ts`): exports
  `TodayProvider({ today, children })` and `useToday(): Date`. **Today** is
  a `Date` at local midnight. `useToday()` outside a provider throws an
  error naming `TodayProvider`; there is no fallback to the real clock.
- `renderer/utils/formatDay/formatDay.ts` (with `formatDay.test.ts`, added
  to `utils/index.ts`): `formatDay(day: Date): string` writes the day of
  the month without a leading zero, store.js's English short month
  (`MONTHS` in `docs/design/prototype/lib/store.js`) and the year: "26 Oct
  2026", "3 Sep 2026". No `Intl`.
- `renderer/pages/DashboardPage/` with `DashboardPage.tsx`,
  `DashboardPage.styles.ts` only if it styles anything, and
  `DashboardPage.stories.tsx` (titled `Pages/DashboardPage`): renders
  PageLayout titled "Dashboard" with the subtitle "Today ·
  {formatDay(useToday())} · balances include imported transactions only",
  and nothing else. It takes no props. Its **Story** wraps it in a
  `TodayProvider` fixed at 26 Oct 2026.

Touches no gate file. The issue-loop's agents write both the code and its
tests (`CLAUDE.md`, Tests).

## Acceptance criteria

- [ ] A RED commit adds the unit tests and the **Story** and fails on them.
- [ ] `formatDay` unit tests: "26 Oct 2026"; "3 Sep 2026" (no leading zero,
      "Sep", not "Sept"); every month's short name as store.js writes it.
- [ ] `useToday` outside a provider throws an error naming
      `TodayProvider`; inside one it returns the provider's day.
- [ ] The **Story** shows the heading "Dashboard" and the subtitle exactly
      "Today · 26 Oct 2026 · balances include imported transactions only".
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `05-page-layout.md`

## User stories addressed

- User stories 22, 23, 25 (the provider and the label), 68

## Notes

- Left out until their features: the Dashboard's StatTiles, BalanceChart,
  SavingPanel and BalanceTable (18, 19) and its `onNavigate`.
