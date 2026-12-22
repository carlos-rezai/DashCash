import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { takeElementAt } from '../takeElementAt/takeElementAt.ts';
import { cloneWithoutIds } from './cloneWithoutIds.ts';

// The proof of the shared copy without ids: it renders the same clipped shape
// twice under different ids, on the element itself and inside it, and once each
// with another shape and another attribute on the element.

type ClippedShapeProps = {
  testId: string;
  id: string;
  viewBox?: string;
  clipWidth?: string;
};

function ClippedShape({
  testId,
  id,
  viewBox = '0 0 10 10',
  clipWidth = '10',
}: ClippedShapeProps) {
  const cut = `${id}-cut`;
  return (
    <div data-testid={testId}>
      <svg id={id} viewBox={viewBox} clipPath={`url(#${cut})`}>
        <clipPath id={cut}>
          <rect width={clipWidth} height="10" />
        </clipPath>
        <rect width="10" height="10" clipPath={`url(#${cut})`} />
      </svg>
    </div>
  );
}

function theShape(canvasElement: HTMLElement, testId: string): Element {
  return takeElementAt(
    [...within(canvasElement).getByTestId(testId).children],
    0,
  );
}

const meta = {
  title: 'Test support/cloneWithoutIds',
  render: () => (
    <div>
      <ClippedShape testId="first" id="a" />
      <ClippedShape testId="second" id="b" />
      <ClippedShape testId="other-shape" id="c" clipWidth="5" />
      <ClippedShape testId="other-attribute" id="d" viewBox="0 0 20 20" />
    </div>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const SameShapeOtherIds: Story = {
  play: async ({ canvasElement }) => {
    const first = theShape(canvasElement, 'first');
    const second = theShape(canvasElement, 'second');
    await expect(first.isEqualNode(second), 'the renders differ').toBe(false);
    await expect(
      cloneWithoutIds(first).isEqualNode(cloneWithoutIds(second)),
    ).toBe(true);
  },
};

export const OtherShape: Story = {
  play: async ({ canvasElement }) => {
    const first = theShape(canvasElement, 'first');
    const other = theShape(canvasElement, 'other-shape');
    await expect(
      cloneWithoutIds(first).isEqualNode(cloneWithoutIds(other)),
    ).toBe(false);
  },
};

export const OtherAttributeOnTheElement: Story = {
  play: async ({ canvasElement }) => {
    const first = theShape(canvasElement, 'first');
    const other = theShape(canvasElement, 'other-attribute');
    await expect(
      cloneWithoutIds(first).isEqualNode(cloneWithoutIds(other)),
    ).toBe(false);
  },
};

export const OriginalKeepsItsIds: Story = {
  play: async ({ canvasElement }) => {
    const first = theShape(canvasElement, 'first');
    const before = first.cloneNode(true);
    cloneWithoutIds(first);
    await expect(first.id).toBe('a');
    await expect(first.isEqualNode(before)).toBe(true);
  },
};
