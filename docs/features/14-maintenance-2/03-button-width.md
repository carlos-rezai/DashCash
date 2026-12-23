---
status: in-progress
---
# Buttons without an icon have the prototype's width

## What to build

A Button with a label and no left icon is wider than the prototype's: 22 px in
md (the Loader's 16 px and the 6 px gap), 20 px in sm (14 px and 6 px). The
hidden loading face reserves that room in every button, since commit 4dfbcd3 (06
ticket 12), also in one that never loads.

SPEC section 3 asks for two things: the prototype's width, and a width that does
not jump when loading starts. Both hold when only a button that can load
reserves the room:

- The Button renders its loading face only when its caller passes `loading`,
  `true` or `false`. Without the prop there is the idle face alone.
- A button that is passed `loading` keeps today's behaviour in both states.
- `aria-busy`, `disabled` and the name of the button stay as they are in every
  case.

Update the comments on the faces, in `Button.tsx` and `Button.styles.ts`. No
**Token**, no other style and no gate file changes. Failing **Stories** first.
**Stories** elsewhere that measured the wrong width: stop and report, do not
edit them.

## Acceptance criteria

- [ ] A RED commit adds the **Stories**; they fail by the 22 and 20 px.
- [ ] **Stories**, md and sm, label only: the button is as wide as its text, its
      padding (14 or 10 px a side) and its borders. Measure the text itself in
      the story; no width written out as a number that depends on the font.
- [ ] The same with a right icon only: its size and one gap more, no room for a
      Loader.
- [ ] A button with `loading={false}` is as wide as with `loading={true}`, md
      and sm, with and without an icon (`LoadingKeepsWidth` stays unchanged).
- [ ] An icon-only button stays square.
- [ ] (review) In Storybook, the reviewer compares the width of at least one
      medium and one small button with the prototype's (`Button.dc.html`), with
      and without loading, and gives the measured numbers in the review. They
      go into the Notes.
- [ ] `npm run verify:full` is green.

## Blocked by

None — can start immediately.
