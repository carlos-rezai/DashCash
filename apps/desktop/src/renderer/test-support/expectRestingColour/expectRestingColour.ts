import { expect, within } from 'storybook/test';
import { readComputedColour } from '../readComputedColour/readComputedColour.ts';

// The colour of the element that holds this text, held at rest. The text is
// looked up as written: an amount keeps its no-break space.
export async function expectRestingColour(
  container: HTMLElement,
  text: string,
  colour: string,
): Promise<void> {
  const element = within(container).getByText(text, {
    normalizer: (written) => written,
  });
  await expect(element.matches(':hover'), `${text} hovered`).toBe(false);
  await expect(getComputedStyle(element).color, `${text} colour`).toBe(
    readComputedColour(colour),
  );
}
