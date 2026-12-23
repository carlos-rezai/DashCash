import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, mocked, userEvent, waitFor, within } from 'storybook/test';
import { takeElementAt } from '../../test-support/takeElementAt/takeElementAt.ts';
import {
  SnackbarsProvider,
  useSnackbars,
} from '../useSnackbars/useSnackbars.tsx';
import { useSettleWrite } from './useSettleWrite.ts';

// The proof of the hook that settles a write: a small consumer inside a
// SnackbarsProvider sends a save and a removal through one hook call, and the
// snackbars are read as plain text from the store. Each story holds its writes
// open and settles them itself, so nothing depends on timing. The file imports
// nothing from the Layers above tokens, as useSnackbars.stories does.

type WritesProps = {
  save: () => Promise<unknown>;
  remove: () => Promise<unknown>;
  onSuccess: () => void;
};

// Invented errors, one per write, each under its own key.
const SAVE_ERROR = {
  key: 'invented-save',
  title: 'Couldn’t save Invented Giro',
};
const REMOVE_ERROR = {
  key: 'invented-remove',
  title: 'Couldn’t remove Invented Giro',
};

// The consumer's buttons and its list of snackbars.
const SAVE = 'Save';
const REMOVE = 'Remove';
const SAVE_THEN_REMOVE = 'Save, then remove';
const LEAVE = 'Leave';
const SNACKBARS = 'Snackbars';

// A snackbar as the consumer lists it: key, tone and title.
const SAVE_ERROR_SHOWN = `${SAVE_ERROR.key} | error | ${SAVE_ERROR.title}`;
const REMOVE_ERROR_SHOWN = `${REMOVE_ERROR.key} | error | ${REMOVE_ERROR.title}`;

// The sender of the writes: one hook call serves all of its buttons.
function WriteSender({ save, remove, onSuccess }: WritesProps) {
  const settle = useSettleWrite();
  return (
    <div>
      <button
        type="button"
        onClick={() => {
          settle(save, SAVE_ERROR, onSuccess);
        }}
      >
        {SAVE}
      </button>
      <button
        type="button"
        onClick={() => {
          settle(remove, REMOVE_ERROR, onSuccess);
        }}
      >
        {REMOVE}
      </button>
      <button
        type="button"
        onClick={() => {
          settle(save, SAVE_ERROR, () => {
            settle(remove, REMOVE_ERROR, onSuccess);
          });
        }}
      >
        {SAVE_THEN_REMOVE}
      </button>
    </div>
  );
}

// The sender, a button that takes it off the screen, and the store's snackbars
// as plain text, oldest first.
function SenderAndSnackbars(props: WritesProps) {
  const { items } = useSnackbars();
  const [open, setOpen] = useState(true);
  return (
    <div>
      {open ? <WriteSender {...props} /> : null}
      <button
        type="button"
        onClick={() => {
          setOpen(false);
        }}
      >
        {LEAVE}
      </button>
      <ul aria-label={SNACKBARS}>
        {items.map((item) => (
          <li key={item.id}>
            {`${item.key ?? '-'} | ${item.tone} | ${item.title}`}
          </li>
        ))}
      </ul>
    </div>
  );
}

// The snackbars as the consumer lists them, oldest first.
function shownSnackbars(canvasElement: HTMLElement): (string | null)[] {
  const list = within(canvasElement).getByRole('list', { name: SNACKBARS });
  return within(list)
    .queryAllByRole('listitem')
    .map((item) => item.textContent);
}

async function waitForSnackbars(
  canvasElement: HTMLElement,
  snackbars: string[],
): Promise<void> {
  await waitFor(async () => {
    await expect(shownSnackbars(canvasElement)).toEqual(snackbars);
  });
}

async function press(canvasElement: HTMLElement, name: string): Promise<void> {
  await userEvent.click(within(canvasElement).getByRole('button', { name }));
}

type HeldWrite = { succeed: () => void; fail: () => void };

// Makes the next call of a send return a write that stays pending until the
// story settles it.
function holdNextWrite(send: () => Promise<unknown>): HeldWrite {
  const held: HeldWrite[] = [];
  const write = new Promise<unknown>((resolve, reject) => {
    held.push({
      succeed: () => {
        resolve(undefined);
      },
      fail: () => {
        reject(new Error('Invented rejection'));
      },
    });
  });
  mocked(send).mockReturnValueOnce(write);
  return takeElementAt(held, 0);
}

const meta = {
  title: 'Hooks/useSettleWrite',
  args: {
    save: fn<() => Promise<unknown>>(),
    remove: fn<() => Promise<unknown>>(),
    onSuccess: fn<() => void>(),
  },
  render: (args) => (
    <SnackbarsProvider>
      <SenderAndSnackbars {...args} />
    </SnackbarsProvider>
  ),
} satisfies Meta<WritesProps>;

export default meta;

type Story = StoryObj<typeof meta>;

// A success calls onSuccess once, not before the write has settled, and shows
// no snackbar.
export const Success: Story = {
  play: async ({ args, canvasElement }) => {
    const write = holdNextWrite(args.save);
    await press(canvasElement, SAVE);
    await expect(args.save).toHaveBeenCalledTimes(1);
    await expect(args.onSuccess, 'still pending').not.toHaveBeenCalled();

    write.succeed();

    await waitFor(async () => {
      await expect(args.onSuccess).toHaveBeenCalledTimes(1);
    });
    await expect(shownSnackbars(canvasElement), 'no snackbar').toEqual([]);
  },
};

// A rejection shows the write's error with its key, tone error and its title,
// and does not call onSuccess.
export const Rejection: Story = {
  play: async ({ args, canvasElement }) => {
    const write = holdNextWrite(args.save);
    await press(canvasElement, SAVE);
    await expect(shownSnackbars(canvasElement), 'still pending').toEqual([]);

    write.fail();

    await waitForSnackbars(canvasElement, [SAVE_ERROR_SHOWN]);
    await expect(args.onSuccess).not.toHaveBeenCalled();
  },
};

// While a write is pending, a second call does not call its send: neither the
// same write's nor another's. After the success the next call does.
export const SecondCallWhilePendingThenSuccess: Story = {
  play: async ({ args, canvasElement }) => {
    const write = holdNextWrite(args.save);
    await press(canvasElement, SAVE);

    await press(canvasElement, SAVE);
    await press(canvasElement, REMOVE);

    await expect(args.save, 'no second save').toHaveBeenCalledTimes(1);
    await expect(args.remove, 'no removal beside it').not.toHaveBeenCalled();

    write.succeed();
    await waitFor(async () => {
      await expect(args.onSuccess).toHaveBeenCalledTimes(1);
    });
    holdNextWrite(args.remove);
    await press(canvasElement, REMOVE);

    await expect(args.remove, 'sent after the success').toHaveBeenCalledTimes(
      1,
    );
  },
};

// The same while the write is on its way to a rejection: the calls beside it
// send nothing, and the next call after the rejection does.
export const SecondCallWhilePendingThenRejection: Story = {
  play: async ({ args, canvasElement }) => {
    const write = holdNextWrite(args.save);
    await press(canvasElement, SAVE);

    await press(canvasElement, SAVE);
    await press(canvasElement, REMOVE);

    await expect(args.save, 'no second save').toHaveBeenCalledTimes(1);
    await expect(args.remove, 'no removal beside it').not.toHaveBeenCalled();

    write.fail();
    await waitForSnackbars(canvasElement, [SAVE_ERROR_SHOWN]);
    holdNextWrite(args.save);
    await press(canvasElement, SAVE);

    await expect(args.save, 'sent after the rejection').toHaveBeenCalledTimes(
      2,
    );
  },
};

// The lock is released before onSuccess: an onSuccess that sends the next
// write gets it sent.
export const OnSuccessSendsTheNextWrite: Story = {
  play: async ({ args, canvasElement }) => {
    const save = holdNextWrite(args.save);
    const removal = holdNextWrite(args.remove);
    await press(canvasElement, SAVE_THEN_REMOVE);
    await expect(args.remove, 'the save still pending').not.toHaveBeenCalled();

    save.succeed();
    await waitFor(async () => {
      await expect(args.remove).toHaveBeenCalledTimes(1);
    });

    removal.succeed();
    await waitFor(async () => {
      await expect(args.onSuccess).toHaveBeenCalledTimes(1);
    });
  },
};

// A retry that succeeds removes the error of the rejected write.
export const RetryRemovesTheError: Story = {
  play: async ({ args, canvasElement }) => {
    const rejected = holdNextWrite(args.save);
    await press(canvasElement, SAVE);
    rejected.fail();
    await waitForSnackbars(canvasElement, [SAVE_ERROR_SHOWN]);

    const retried = holdNextWrite(args.save);
    await press(canvasElement, SAVE);
    retried.succeed();

    await waitForSnackbars(canvasElement, []);
    await expect(args.onSuccess).toHaveBeenCalledTimes(1);
  },
};

// A success removes only its own write's error: one with another key stays.
export const OtherErrorStays: Story = {
  play: async ({ args, canvasElement }) => {
    const removal = holdNextWrite(args.remove);
    await press(canvasElement, REMOVE);
    removal.fail();
    await waitForSnackbars(canvasElement, [REMOVE_ERROR_SHOWN]);
    const rejected = holdNextWrite(args.save);
    await press(canvasElement, SAVE);
    rejected.fail();
    await waitForSnackbars(canvasElement, [
      REMOVE_ERROR_SHOWN,
      SAVE_ERROR_SHOWN,
    ]);

    const retried = holdNextWrite(args.save);
    await press(canvasElement, SAVE);
    retried.succeed();

    await waitForSnackbars(canvasElement, [REMOVE_ERROR_SHOWN]);
  },
};

// onSuccess is called also when the sender has left the screen by the time its
// write succeeds, as a merged Category's dialog does.
export const SuccessAfterTheSenderLeft: Story = {
  play: async ({ args, canvasElement }) => {
    const write = holdNextWrite(args.save);
    await press(canvasElement, SAVE);
    await press(canvasElement, LEAVE);
    await expect(
      within(canvasElement).queryByRole('button', { name: SAVE }),
      'the sender gone',
    ).toBeNull();
    await expect(args.onSuccess, 'still pending').not.toHaveBeenCalled();

    write.succeed();

    await waitFor(async () => {
      await expect(args.onSuccess).toHaveBeenCalledTimes(1);
    });
  },
};
