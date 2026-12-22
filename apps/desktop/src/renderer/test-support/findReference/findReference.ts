import { within } from 'storybook/test';

// The reference a story renders hidden beside what it shows: the first element
// inside the test id. Throws, naming the test id, when there is none.
export function findReference(
  canvasElement: HTMLElement,
  testId: string,
): Element {
  const element = within(canvasElement).getByTestId(testId).firstElementChild;
  if (element === null) {
    throw new Error(`no reference ${testId}`);
  }
  return element;
}
