import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { SnackbarsProvider } from '../../hooks/useSnackbars/useSnackbars.tsx';
import { Notifications } from '../Notifications/Notifications.tsx';
import { findNotifications } from './findNotifications.ts';

// The proof of the shared region lookup: the snackbar stack beside a region of
// another name.

const meta = {
  title: 'Test support/findNotifications',
  render: () => (
    <SnackbarsProvider>
      <section aria-label="Invented region" />
      <Notifications />
    </SnackbarsProvider>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const RegionIsFound: Story = {
  play: async ({ canvasElement }) => {
    await expect(findNotifications(canvasElement)).toHaveAttribute(
      'aria-label',
      'Notifications',
    );
  },
};
