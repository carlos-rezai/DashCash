import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent } from 'storybook/test';
import {
  SnackbarsProvider,
  useSnackbars,
} from '../../hooks/useSnackbars/useSnackbars.tsx';
import { Notifications } from '../Notifications/Notifications.tsx';
import { waitForSnackbars } from '../waitForSnackbars/waitForSnackbars.ts';
import {
  EARLIER_TITLE,
  OTHER_KEYED_TITLE,
  OTHER_TITLE,
  OtherSnackbars,
  SHOW_OTHERS,
} from './OtherSnackbars.tsx';

// The proof of the shared other snackbars: its button shows them in the stack
// beside it, and a second button notifies another error under the given key.

const EARLIER_KEY = 'invented-write';
const LATER_TITLE = 'Invented later error';
const NOTIFY_LATER = 'Notify under the same key';

function LaterNotifier() {
  const { notify } = useSnackbars();
  return (
    <button
      type="button"
      onClick={() => {
        notify({ key: EARLIER_KEY, tone: 'error', title: LATER_TITLE });
      }}
    >
      {NOTIFY_LATER}
    </button>
  );
}

const meta = {
  title: 'Test support/OtherSnackbars',
  render: () => (
    <SnackbarsProvider>
      <OtherSnackbars earlierKey={EARLIER_KEY} />
      <LaterNotifier />
      <Notifications />
    </SnackbarsProvider>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const ThreeTitlesInOrder: Story = {
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole('button', { name: SHOW_OTHERS }));
    await waitForSnackbars(canvasElement, [
      OTHER_TITLE,
      OTHER_KEYED_TITLE,
      EARLIER_TITLE,
    ]);
  },
};

export const LaterOneReplacesEarlierError: Story = {
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole('button', { name: SHOW_OTHERS }));
    await userEvent.click(canvas.getByRole('button', { name: NOTIFY_LATER }));
    await waitForSnackbars(canvasElement, [
      OTHER_TITLE,
      OTHER_KEYED_TITLE,
      LATER_TITLE,
    ]);
  },
};
