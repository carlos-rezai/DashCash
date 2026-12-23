import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import {
  SnackbarsProvider,
  useSnackbars,
} from '../../hooks/useSnackbars/useSnackbars.tsx';
import { Notifications } from '../Notifications/Notifications.tsx';
import { waitForSnackbars } from './waitForSnackbars.ts';

// The proof of the shared snackbar wait: a button notifies two snackbars, the
// stack beside it shows them.

const FIRST = 'Invented first notice';
const SECOND = 'Invented second notice';
const NOTIFY = 'Notify';

function Notifier() {
  const { notify } = useSnackbars();
  return (
    <button
      type="button"
      onClick={() => {
        notify({ tone: 'info', title: FIRST });
        notify({ tone: 'info', title: SECOND });
      }}
    >
      {NOTIFY}
    </button>
  );
}

const meta = {
  title: 'Test support/waitForSnackbars',
  render: () => (
    <SnackbarsProvider>
      <Notifier />
      <Notifications />
    </SnackbarsProvider>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

// The wait starts before the snackbars show.
export const TextsInTheirOrder: Story = {
  play: async ({ canvas, canvasElement }) => {
    const shown = waitForSnackbars(canvasElement, [FIRST, SECOND]);
    await userEvent.click(canvas.getByRole('button', { name: NOTIFY }));
    await shown;
  },
};

export const AnotherOrderRejects: Story = {
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole('button', { name: NOTIFY }));
    await expect(
      waitForSnackbars(canvasElement, [SECOND, FIRST]),
    ).rejects.toThrow('the snackbars');
  },
};
