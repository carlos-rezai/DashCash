---
status: in-progress
---
# SettingsPage

## Parent PRD

`prd.md`

## What to build

The Settings **Page**, empty (plan Phase 12; PRD "Empty pages and Today",
Implementation Decisions "Pages"; design log Q24).
`renderer/pages/SettingsPage/` with `SettingsPage.tsx` and
`SettingsPage.stories.tsx` (titled `Pages/SettingsPage`) renders
PageLayout titled "Settings" with the subtitle "Reminders, updates, bank
profiles and your local data.", verbatim from `SettingsPage.dc.html`, and
nothing else. It takes no props.

Touches no gate file. The issue-loop's agents write both the code and its
tests (`CLAUDE.md`, Tests).

## Acceptance criteria

- [ ] A RED commit adds the **Story** and fails on it.
- [ ] The **Story** shows the heading "Settings" and the subtitle verbatim
      from `SettingsPage.dc.html`.
- [ ] `npm run verify` is green.

## Blocked by

- Blocked by `05-page-layout.md`

## User stories addressed

- User story 24 (Settings), 68

## Notes

- Left out until their features: the grid and its cards, ReminderSettings
  (21), UpdateSettings (23), DataSettings and BankProfiles (24). A grid
  without its cards changes nothing visible (`CLAUDE.md`, Design).
