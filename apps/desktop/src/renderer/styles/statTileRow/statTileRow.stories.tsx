import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { StatTileRow } from './statTileRow.ts';

// ImportWizard.dc.html: the tiles stand --space-6 apart.
const GAP = 20.4;

// A container with room for every child's text, and one whose columns are
// narrower than any of them.
const FRAME_WIDTH = 800;
const NARROW_FRAME = 200;

// Invented texts of one word each and of unequal length, so that columns sized
// by their content would differ, and none can wrap.
const THREE = ['Transactions', 'Uncategorised', 'Reimbursements'];
const FOUR = [...THREE, 'Misinterpretations'];

// Plain children stand in for StatTiles, which a base style may not import.
function Sample({
  texts,
  width = FRAME_WIDTH,
}: {
  texts: string[];
  width?: number;
}) {
  return (
    <div data-testid="frame" style={{ width: `${String(width)}px` }}>
      <StatTileRow>
        {texts.map((text) => (
          <div key={text} data-testid="child">
            {text}
          </div>
        ))}
      </StatTileRow>
    </div>
  );
}

function box(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

function textWidth(element: Element): number {
  const range = document.createRange();
  range.selectNodeContents(element);
  return range.getBoundingClientRect().width;
}

// The children stand side by side across the whole container, 20.4 px apart,
// each with an equal share of the width the gaps leave.
async function expectSharedRow(
  canvasElement: HTMLElement,
  count: number,
): Promise<void> {
  const canvas = within(canvasElement);
  const frame = box(canvas.getByTestId('frame'));
  const children = canvas.getAllByTestId('child').map(box);
  await expect(children).toHaveLength(count);
  for (const [index, child] of children.entries()) {
    await expect(
      child.top,
      `child ${String(index + 1)} in the one row`,
    ).toBeCloseTo(frame.top, 1);
  }

  const share = (frame.width - (count - 1) * GAP) / count;
  for (const [index, child] of children.entries()) {
    const name = `child ${String(index + 1)}`;
    await expect(child.width, `${name} width`).toBeCloseTo(share, 1);
    await expect(child.left, `${name} place`).toBeCloseTo(
      frame.left + index * (share + GAP),
      1,
    );
  }
}

const meta = {
  title: 'Styles/statTileRow',
  render: () => <Sample texts={FOUR} />,
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

// Four children, as on the Preview step.
export const FourChildren: Story = {
  play: async ({ canvasElement }) => {
    await expectSharedRow(canvasElement, 4);
  },
};

// Three children fill the same width, with no empty fourth column.
export const ThreeChildren: Story = {
  render: () => <Sample texts={THREE} />,
  play: async ({ canvasElement }) => {
    await expectSharedRow(canvasElement, 3);
  },
};

// In a row too narrow for its children's texts, the columns stay equal and
// inside the row.
export const NarrowRow: Story = {
  render: () => <Sample texts={FOUR} width={NARROW_FRAME} />,
  play: async ({ canvas, canvasElement }) => {
    await expectSharedRow(canvasElement, 4);
    for (const child of canvas.getAllByTestId('child')) {
      await expect(
        textWidth(child),
        `${child.textContent} wider than its column`,
      ).toBeGreaterThan(box(child).width);
    }
  },
};
