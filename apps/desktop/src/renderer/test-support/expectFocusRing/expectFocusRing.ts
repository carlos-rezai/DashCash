import { expect } from 'storybook/test';
import { readComputedColour } from '../readComputedColour/readComputedColour.ts';

// --color-accent, written out from dashcash-dark.css, apart from the Theme.
const ACCENT = '#749dc4';

// A keyboard focus shows the 2 px accent ring, offset 2 (SPEC, Focus/hover).
export async function expectFocusRing(element: HTMLElement): Promise<void> {
  await expect(document.activeElement === element, 'focused').toBe(true);
  await expect(element.matches(':focus-visible'), 'focus-visible').toBe(true);
  const style = getComputedStyle(element);
  await expect(style.outlineStyle, 'outline style').toBe('solid');
  await expect(style.outlineWidth, 'outline width').toBe('2px');
  await expect(style.outlineColor, 'outline colour').toBe(
    readComputedColour(ACCENT),
  );
  await expect(style.outlineOffset, 'outline offset').toBe('2px');
}
