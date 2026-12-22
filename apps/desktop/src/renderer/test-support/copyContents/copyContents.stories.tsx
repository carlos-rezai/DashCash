import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { takeElementAt } from '../takeElementAt/takeElementAt.ts';
import { copyContents } from './copyContents.ts';

// The proof of the shared copy of an element's contents: it renders text, an
// element with attributes of its own and one inside it, and text again, in a
// source element that carries attributes of its own.

const meta = {
  title: 'Test support/copyContents',
  render: () => (
    <div data-testid="source" id="source" title="the source">
      before
      <span id="outer" title="outer">
        <b id="inner" data-kind="deep">
          inside
        </b>
      </span>
      after
    </div>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const EveryNodeAsItIs: Story = {
  play: async ({ canvasElement }) => {
    const source = within(canvasElement).getByTestId('source');
    const nodes = [...source.childNodes];
    await expect(nodes, 'text, element, text').toHaveLength(3);

    const copy = copyContents(source);

    await expect(copy.tagName, 'a div').toBe('DIV');
    await expect([...copy.attributes], 'without attributes').toHaveLength(0);
    await expect([...copy.childNodes], 'every node').toHaveLength(nodes.length);
    for (const [index, node] of nodes.entries()) {
      // isEqualNode compares every attribute and every node below.
      await expect(
        takeElementAt([...copy.childNodes], index).isEqualNode(node),
        `node ${String(index)}`,
      ).toBe(true);
    }
  },
};

export const OriginalKeepsItsContents: Story = {
  play: async ({ canvasElement }) => {
    const source = within(canvasElement).getByTestId('source');
    const before = source.cloneNode(true);
    copyContents(source);
    await expect(source.isEqualNode(before)).toBe(true);
  },
};
