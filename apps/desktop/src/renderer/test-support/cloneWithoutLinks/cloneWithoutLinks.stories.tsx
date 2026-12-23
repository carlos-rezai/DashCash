import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { FormField } from '../../components/FormField/FormField.tsx';
import { Input } from '../../primitives/Input/Input.tsx';
import { takeElementAt } from '../takeElementAt/takeElementAt.ts';
import { cloneWithoutLinks } from './cloneWithoutLinks.ts';

// The proof of the shared copy without links: it renders the same FormField
// twice, whose label and control are linked by different ids, and once with
// another label.

const LABEL = 'Name';

function noop(): void {
  // The field is only looked at.
}

function Field({ testId, label }: { testId: string; label: string }) {
  return (
    <div data-testid={testId}>
      <FormField label={label}>
        <Input value="" onChange={noop} />
      </FormField>
    </div>
  );
}

function theField(canvasElement: HTMLElement, testId: string): Element {
  return takeElementAt(
    [...within(canvasElement).getByTestId(testId).children],
    0,
  );
}

const meta = {
  title: 'Test support/cloneWithoutLinks',
  render: () => (
    <div>
      <Field testId="first" label={LABEL} />
      <Field testId="second" label={LABEL} />
      <Field testId="other-label" label="Colour" />
    </div>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const SameFieldOtherLinks: Story = {
  play: async ({ canvasElement }) => {
    const first = theField(canvasElement, 'first');
    const second = theField(canvasElement, 'second');
    await expect(first.isEqualNode(second), 'the renders differ').toBe(false);
    await expect(
      cloneWithoutLinks(first).isEqualNode(cloneWithoutLinks(second)),
    ).toBe(true);
  },
};

export const OtherLabel: Story = {
  play: async ({ canvasElement }) => {
    const first = theField(canvasElement, 'first');
    const other = theField(canvasElement, 'other-label');
    await expect(
      cloneWithoutLinks(first).isEqualNode(cloneWithoutLinks(other)),
    ).toBe(false);
  },
};

export const OriginalKeepsItsLinks: Story = {
  play: async ({ canvasElement }) => {
    const first = theField(canvasElement, 'first');
    const before = first.cloneNode(true);
    cloneWithoutLinks(first);
    await expect(within(canvasElement).getAllByLabelText(LABEL)[0]).toBe(
      first.querySelector('input'),
    );
    await expect(first.isEqualNode(before)).toBe(true);
  },
};
