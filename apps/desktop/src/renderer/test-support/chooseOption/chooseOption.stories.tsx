import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { chooseOption } from './chooseOption.ts';

// The proof of the shared option choice: it renders a native select, and its
// Play function chooses from it. The values are ids, as in the app, so only the
// option element finds a name that holds "&".

const meta = {
  title: 'Test support/chooseOption',
  render: () => (
    <select aria-label="Category">
      <option value="1">Groceries</option>
      <option value="2">Phone &amp; internet</option>
    </select>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const NameWithAmpersand: Story = {
  play: async ({ canvasElement }) => {
    const select = within(canvasElement).getByRole('combobox', {
      name: 'Category',
    });

    await chooseOption(select, 'Phone & internet');

    await expect(select).toHaveDisplayValue('Phone & internet');
  },
};
