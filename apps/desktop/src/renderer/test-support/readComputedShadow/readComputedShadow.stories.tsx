import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { readComputedShadow } from './readComputedShadow.ts';

// The proof of the shared shadow probe: it renders nothing, and its Play
// functions call it.

// --shadow-lg written out, as the stories' expected values write it.
const SHADOW_LG =
  '0 0 0 1px color-mix(in srgb, #e9f1fa 8%, transparent), 0 18px 48px rgba(5, 10, 16, 0.55)';

const meta = {
  title: 'Test support/readComputedShadow',
  render: () => <div />,
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const LargeShadow: Story = {
  play: async () => {
    // What an element styled with the shadow computes, read without the probe.
    const reference = document.createElement('p');
    reference.style.boxShadow = SHADOW_LG;
    document.body.append(reference);
    const expected = getComputedStyle(reference).boxShadow;
    reference.remove();

    await expect(expected).not.toBe('none');
    await expect(readComputedShadow(SHADOW_LG)).toBe(expected);
  },
};

export const NoShadow: Story = {
  play: async () => {
    await expect(readComputedShadow('none')).toBe('none');
  },
};

export const NotAShadow: Story = {
  play: async () => {
    await expect(() => readComputedShadow('not a shadow')).toThrow(
      'not a CSS shadow: not a shadow',
    );
  },
};

export const LeavesNoProbe: Story = {
  play: async () => {
    const before = document.body.cloneNode(true);

    readComputedShadow(SHADOW_LG);
    await expect(document.body.isEqualNode(before)).toBe(true);

    await expect(() => readComputedShadow('not a shadow')).toThrow();
    await expect(document.body.isEqualNode(before)).toBe(true);
  },
};
