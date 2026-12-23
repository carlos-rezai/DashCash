import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import {
  SnackbarsProvider,
  useSnackbars,
} from '../../hooks/useSnackbars/useSnackbars.tsx';
import { Notifications } from './Notifications.tsx';

// The proof of the shared snackbar stack: a button notifies the store, and the
// region beside it shows the snackbar and dismisses it.

const TITLE = 'Invented notice';
const NOTIFY = 'Notify';

function Notifier() {
  const { notify } = useSnackbars();
  return (
    <button
      type="button"
      onClick={() => {
        notify({ tone: 'info', title: TITLE });
      }}
    >
      {NOTIFY}
    </button>
  );
}

const meta = {
  title: 'Test support/Notifications',
  render: () => (
    <SnackbarsProvider>
      <Notifier />
      <Notifications />
    </SnackbarsProvider>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const NotifiedSnackbarShows: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: NOTIFY }));
    const region = canvas.getByRole('region', { name: 'Notifications' });
    await expect(within(region).getByText(TITLE)).toBeVisible();
  },
};

export const CloseButtonRemovesIt: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: NOTIFY }));
    await userEvent.click(canvas.getByRole('button', { name: 'Dismiss' }));
    await expect(canvas.queryByText(TITLE)).not.toBeInTheDocument();
  },
};
