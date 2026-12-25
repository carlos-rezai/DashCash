import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, mocked, userEvent, waitFor, within } from 'storybook/test';
import { takeElementAt } from '../../test-support/takeElementAt/takeElementAt.ts';
import { useStoredList } from './useStoredList.ts';

// The proof of the hook that reads a stored list: a small consumer shows the
// hook's status and items as text and re-reads at a press. Each story holds its
// reads open and settles them itself, so nothing depends on timing. The file
// imports nothing from the Layers above tokens, as useDialog.stories does.

type ListReaderProps = { read: () => Promise<string[]> };

// Invented items, in an order that is not the alphabet's.
const STORED_ITEMS = ['Invented Savings', 'Invented Giro', 'Invented Cash'];
const CHANGED_ITEMS = ['Invented Depot', 'Invented Savings'];

// The consumer's button and the names of what it shows.
const RE_READ = 'Re-read';
const STATUS = 'Status';
const ITEMS = 'Items';
const RE_READ_PROMISE = 'Re-read promise';
const RE_READ_FUNCTION = 'Re-read function';

// What the promise of the latest re-read has done.
type PromiseState = 'none' | 'pending' | 'resolved' | 'rejected';

const SAME = 'same as at first';
const CHANGED = 'changed';

function ListReader({ read }: ListReaderProps) {
  const { status, items, reRead } = useStoredList<string>(read);
  const [firstReRead] = useState(() => reRead);
  const [promiseState, setPromiseState] = useState<PromiseState>('none');
  return (
    <div>
      <button
        type="button"
        onClick={() => {
          setPromiseState('pending');
          reRead().then(
            () => {
              setPromiseState('resolved');
            },
            () => {
              setPromiseState('rejected');
            },
          );
        }}
      >
        {RE_READ}
      </button>
      <p role="status" aria-label={STATUS}>
        {status}
      </p>
      <ul aria-label={ITEMS}>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <p role="status" aria-label={RE_READ_PROMISE}>
        {promiseState}
      </p>
      <p role="status" aria-label={RE_READ_FUNCTION}>
        {reRead === firstReRead ? SAME : CHANGED}
      </p>
    </div>
  );
}

function shownText(canvasElement: HTMLElement, name: string): string | null {
  return within(canvasElement).getByRole('status', { name }).textContent;
}

function shownItems(canvasElement: HTMLElement): (string | null)[] {
  const list = within(canvasElement).getByRole('list', { name: ITEMS });
  return within(list)
    .queryAllByRole('listitem')
    .map((item) => item.textContent);
}

async function expectList(
  canvasElement: HTMLElement,
  status: string,
  items: string[],
): Promise<void> {
  await expect(shownText(canvasElement, STATUS)).toBe(status);
  await expect(shownItems(canvasElement)).toEqual(items);
}

async function waitForList(
  canvasElement: HTMLElement,
  status: string,
  items: string[],
): Promise<void> {
  await waitFor(async () => {
    await expectList(canvasElement, status, items);
  });
}

async function pressReRead(canvasElement: HTMLElement): Promise<void> {
  await userEvent.click(
    within(canvasElement).getByRole('button', { name: RE_READ }),
  );
}

async function expectReReadPending(canvasElement: HTMLElement): Promise<void> {
  await expect(shownText(canvasElement, RE_READ_PROMISE)).toBe('pending');
}

// The re-read has resolved, and the hook still hands out the same reRead.
async function waitForReReadResolved(
  canvasElement: HTMLElement,
): Promise<void> {
  await waitFor(async () => {
    await expect(shownText(canvasElement, RE_READ_PROMISE)).toBe('resolved');
  });
  await expect(shownText(canvasElement, RE_READ_FUNCTION)).toBe(SAME);
}

type HeldRead = { succeed: (items: string[]) => void; fail: () => void };

// Makes the next call of read return a read that stays pending until the story
// settles it.
function holdNextRead(read: () => Promise<string[]>): HeldRead {
  const held: HeldRead[] = [];
  const pending = new Promise<string[]>((resolve, reject) => {
    held.push({
      succeed: resolve,
      fail: () => {
        reject(new Error('Invented rejection'));
      },
    });
  });
  mocked(read).mockReturnValueOnce(pending);
  return takeElementAt(held, 0);
}

// The read at mount, held before each story renders.
let firstRead: HeldRead;

const meta = {
  title: 'Hooks/useStoredList',
  args: { read: fn<() => Promise<string[]>>() },
  beforeEach: ({ args }) => {
    firstRead = holdNextRead(args.read);
  },
  render: (args) => <ListReader {...args} />,
} satisfies Meta<ListReaderProps>;

export default meta;

type Story = StoryObj<typeof meta>;

// While the read at mount is pending: loading, with no items.
export const FirstReadPending: Story = {
  play: async ({ args, canvasElement }) => {
    await expectList(canvasElement, 'loading', []);
    await expect(args.read).toHaveBeenCalledTimes(1);
  },
};

// The items show in the order they were read, and the read is not repeated.
export const FirstReadReady: Story = {
  play: async ({ args, canvasElement }) => {
    firstRead.succeed(STORED_ITEMS);

    await waitForList(canvasElement, 'ready', STORED_ITEMS);
    await expect(args.read).toHaveBeenCalledTimes(1);
  },
};

export const FirstReadFailed: Story = {
  play: async ({ args, canvasElement }) => {
    firstRead.fail();

    await waitForList(canvasElement, 'failed', []);
    await expect(args.read).toHaveBeenCalledTimes(1);
  },
};

// The old items stay until the re-read settles, and its promise resolves only
// then.
export const ReReadChangesTheItems: Story = {
  play: async ({ args, canvasElement }) => {
    firstRead.succeed(STORED_ITEMS);
    await waitForList(canvasElement, 'ready', STORED_ITEMS);

    const reRead = holdNextRead(args.read);
    await pressReRead(canvasElement);

    await expect(args.read).toHaveBeenCalledTimes(2);
    await expectList(canvasElement, 'ready', STORED_ITEMS);
    await expectReReadPending(canvasElement);

    reRead.succeed(CHANGED_ITEMS);

    await waitForReReadResolved(canvasElement);
    await waitForList(canvasElement, 'ready', CHANGED_ITEMS);
  },
};

// A failed re-read empties the list, but its promise resolves all the same.
export const FailedReRead: Story = {
  play: async ({ args, canvasElement }) => {
    firstRead.succeed(STORED_ITEMS);
    await waitForList(canvasElement, 'ready', STORED_ITEMS);

    const reRead = holdNextRead(args.read);
    await pressReRead(canvasElement);
    await expectList(canvasElement, 'ready', STORED_ITEMS);
    await expectReReadPending(canvasElement);

    reRead.fail();

    await waitForReReadResolved(canvasElement);
    await waitForList(canvasElement, 'failed', []);
  },
};

// After a failure the status stays failed until the re-read settles, then it is
// ready with the items.
export const ReReadAfterAFailure: Story = {
  play: async ({ args, canvasElement }) => {
    firstRead.fail();
    await waitForList(canvasElement, 'failed', []);

    const reRead = holdNextRead(args.read);
    await pressReRead(canvasElement);
    await expectList(canvasElement, 'failed', []);
    await expectReReadPending(canvasElement);

    reRead.succeed(STORED_ITEMS);

    await waitForReReadResolved(canvasElement);
    await waitForList(canvasElement, 'ready', STORED_ITEMS);
  },
};
