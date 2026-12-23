import type { Meta, StoryObj } from '@storybook/react-vite';
import { useRef } from 'react';
import { expect, userEvent, within } from 'storybook/test';
import { useDialog } from './useDialog.ts';

// The proof of the hook that holds what a dialog is open for: a small consumer
// opens and closes it, keeps a close for later as a pending write does, and
// shows what it is open for as text. The file imports nothing from the Layers
// above tokens, as useSettleWrite.stories does.

// The consumer's buttons and what it opens them for.
const OPEN_FIRST = 'Open the first';
const OPEN_SECOND = 'Open the second';
const OPEN_NEW = 'Open a new one';
const CLOSE = 'Close';
const KEEP_CLOSE = 'Keep this close';
const CALL_KEPT_CLOSE = 'Call the kept close';
const FIRST_ID = 'invented-first';
const SECOND_ID = 'invented-second';

const CLOSED = 'Closed';

// An id in quotes, so that '' shows and is not read as closed.
function openFor(id: string): string {
  return `Open for '${id}'`;
}

function DialogOpener() {
  const dialog = useDialog();
  const keptClose = useRef<(() => void) | null>(null);
  return (
    <div>
      <button
        type="button"
        onClick={() => {
          dialog.open(FIRST_ID);
        }}
      >
        {OPEN_FIRST}
      </button>
      <button
        type="button"
        onClick={() => {
          dialog.open(SECOND_ID);
        }}
      >
        {OPEN_SECOND}
      </button>
      <button
        type="button"
        onClick={() => {
          dialog.open('');
        }}
      >
        {OPEN_NEW}
      </button>
      <button
        type="button"
        onClick={() => {
          dialog.close();
        }}
      >
        {CLOSE}
      </button>
      <button
        type="button"
        onClick={() => {
          keptClose.current = dialog.close;
        }}
      >
        {KEEP_CLOSE}
      </button>
      <button
        type="button"
        onClick={() => {
          keptClose.current?.();
        }}
      >
        {CALL_KEPT_CLOSE}
      </button>
      <p role="status">
        {dialog.openFor === null ? CLOSED : openFor(dialog.openFor)}
      </p>
    </div>
  );
}

async function press(canvasElement: HTMLElement, name: string): Promise<void> {
  await userEvent.click(within(canvasElement).getByRole('button', { name }));
}

async function expectShown(
  canvasElement: HTMLElement,
  text: string,
): Promise<void> {
  await expect(within(canvasElement).getByRole('status').textContent).toBe(
    text,
  );
}

const meta = {
  title: 'Hooks/useDialog',
  render: () => <DialogOpener />,
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const ClosedAtFirst: Story = {
  play: async ({ canvasElement }) => {
    await expectShown(canvasElement, CLOSED);
  },
};

export const OpenForAnId: Story = {
  play: async ({ canvasElement }) => {
    await press(canvasElement, OPEN_FIRST);

    await expectShown(canvasElement, openFor(FIRST_ID));
  },
};

// '' stands for a new one: the dialog is open.
export const OpenForANewOne: Story = {
  play: async ({ canvasElement }) => {
    await press(canvasElement, OPEN_NEW);

    await expectShown(canvasElement, openFor(''));
  },
};

export const OpenForAnotherIdWhileOpen: Story = {
  play: async ({ canvasElement }) => {
    await press(canvasElement, OPEN_FIRST);
    await expectShown(canvasElement, openFor(FIRST_ID));

    await press(canvasElement, OPEN_SECOND);

    await expectShown(canvasElement, openFor(SECOND_ID));
  },
};

export const ClosedAgain: Story = {
  play: async ({ canvasElement }) => {
    await press(canvasElement, OPEN_FIRST);
    await expectShown(canvasElement, openFor(FIRST_ID));

    await press(canvasElement, CLOSE);

    await expectShown(canvasElement, CLOSED);
  },
};

// A close closes the opening it was handed out for alone: kept from the first
// one, it leaves a second opening for the same id open.
export const KeptCloseLeavesTheNextOpening: Story = {
  play: async ({ canvasElement }) => {
    await press(canvasElement, OPEN_FIRST);
    await press(canvasElement, KEEP_CLOSE);
    await press(canvasElement, CLOSE);
    await press(canvasElement, OPEN_FIRST);
    await expectShown(canvasElement, openFor(FIRST_ID));

    await press(canvasElement, CALL_KEPT_CLOSE);

    await expectShown(canvasElement, openFor(FIRST_ID));
  },
};

// Opening for the id it is already open for keeps the opening, so a close kept
// from before still closes it.
export const OpeningAgainKeepsTheOpening: Story = {
  play: async ({ canvasElement }) => {
    await press(canvasElement, OPEN_FIRST);
    await press(canvasElement, KEEP_CLOSE);
    await press(canvasElement, OPEN_FIRST);
    await expectShown(canvasElement, openFor(FIRST_ID));

    await press(canvasElement, CALL_KEPT_CLOSE);

    await expectShown(canvasElement, CLOSED);
  },
};
