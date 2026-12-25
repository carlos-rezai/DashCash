import { expect } from 'storybook/test';
import { readTextBox } from '../readTextBox/readTextBox.ts';

// The cell's text ends at its right padding, with room on its left.
export async function expectTextAtRight(
  cell: HTMLElement,
  padding: number,
): Promise<void> {
  const name = cell.textContent;
  const text = readTextBox(cell);
  const own = cell.getBoundingClientRect();
  await expect(
    text.left - own.left,
    `${name}: room beside the text`,
  ).toBeGreaterThan(padding + 10);
  await expect(text.right, `${name} at the right`).toBeCloseTo(
    own.right - padding,
    1,
  );
}
