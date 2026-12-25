import { expect, within } from 'storybook/test';
import { readComputedColour } from '../readComputedColour/readComputedColour.ts';

// The colour of the element that holds this text, held at rest.
export async function expectRestingColour(
  container: HTMLElement,
  text: string,
  colour: string,
): Promise<void> {
  const element = within(container).getByText(text);
  await expect(element.matches(':hover'), `${text} hovered`).toBe(false);
  await expect(getComputedStyle(element).color, `${text} colour`).toBe(
    readComputedColour(colour),
  );
}
