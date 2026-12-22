import { useState, type ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { takeElementAt } from '../../test-support/takeElementAt/takeElementAt.ts';
import { SnackbarsProvider, useSnackbars } from './useSnackbars.tsx';

// The proof of the app-wide snackbar store: a small consumer inside the
// provider calls notify, dismiss and dismissKey from its buttons and lists the
// store's items as plain text, and the ids notify returned. The store imports
// nothing from components/ or above (design log D6), and neither does this
// file: the host's rendering is proved by App/AppSnackbars.

// The ticket's interface: the provider takes only its children; the hook
// returns items, notify, dismiss and dismissKey and nothing else. notify takes
// an item without its id plus an optional key and returns the id; dismiss
// takes an id, dismissKey a key; each item carries its id and its key.
// Typecheck fails when a function goes, one is added, or a type changes.
type Exactly<Actual, Expected> = [Actual] extends [Expected]
  ? [Expected] extends [Actual]
    ? true
    : false
  : false;
type Store = ReturnType<typeof useSnackbars>;
type Notified = Parameters<Store['notify']>[0];
type Item = Store['items'][number];
const ONLY_CHILDREN: Exactly<
  keyof ComponentProps<typeof SnackbarsProvider>,
  'children'
> = true;
const THE_TICKET_INTERFACE: Exactly<
  keyof Store,
  'items' | 'notify' | 'dismiss' | 'dismissKey'
> = true;
const NOTIFY_RETURNS_THE_ID: Exactly<
  ReturnType<Store['notify']>,
  string
> = true;
const NOTIFY_TAKES_NO_ID: 'id' extends keyof Notified ? false : true = true;
const NOTIFY_KEY_IS_OPTIONAL: object extends Pick<Notified, 'key'>
  ? true
  : false = true;
const DISMISS_TAKES_AN_ID: Exactly<Store['dismiss'], (id: string) => void> =
  true;
const DISMISS_KEY_TAKES_A_KEY: Exactly<
  Store['dismissKey'],
  (key: string) => void
> = true;
const ITEM_ID_IS_A_STRING: Exactly<Item['id'], string> = true;
const ITEM_KEY_IS_OPTIONAL: object extends Pick<Item, 'key'> ? true : false =
  true;

// SnackbarHost's accessible name: the store renders no host.
const REGION = 'Notifications';

// Invented error titles: two under the key "first", one under "second".
const FIRST_KEY = 'first';
const SECOND_KEY = 'second';
const FIRST_TITLE = 'Couldn’t save Invented Giro';
const FIRST_AGAIN_TITLE = 'Couldn’t save Invented Giro again';
const SECOND_TITLE = 'Couldn’t delete Invented Card';
// An empty key is no key, as in store.js: two of these stack.
const EMPTY_KEY = '';
const EMPTY_TITLE = 'Couldn’t load Invented Savings';
const EMPTY_AGAIN_TITLE = 'Couldn’t load Invented Savings again';

// The consumer's buttons, the list of items and the list of returned ids.
const NOTIFY_FIRST = 'Notify first';
const NOTIFY_FIRST_AGAIN = 'Notify first again';
const NOTIFY_SECOND = 'Notify second';
const NOTIFY_EMPTY_KEY = 'Notify with an empty key';
const NOTIFY_EMPTY_KEY_AGAIN = 'Notify with an empty key again';
const DISMISS_FIRST_ID = 'Dismiss the first id';
const DISMISS_FIRST_KEY = 'Dismiss the first key';
const DISMISS_EMPTY_KEY = 'Dismiss the empty key';
const ITEMS = 'Items';
const IDS = 'Returned ids';

// An item as the consumer lists it: id, key (none: "-"), tone and title.
function describeItem(item: {
  id: string;
  key?: string;
  tone: string;
  title: string;
}): string {
  return `${item.id} | ${item.key ?? '-'} | ${item.tone} | ${item.title}`;
}

// A small consumer: one button per call, the store's items as plain text,
// oldest first, and the ids notify returned, in order.
function SnackbarsCaller() {
  const { items, notify, dismiss, dismissKey } = useSnackbars();
  const [ids, setIds] = useState<string[]>([]);

  const notifyError = (key: string, title: string) => {
    const id = notify({ key, tone: 'error', title });
    setIds((returned) => [...returned, id]);
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          notifyError(FIRST_KEY, FIRST_TITLE);
        }}
      >
        {NOTIFY_FIRST}
      </button>
      <button
        type="button"
        onClick={() => {
          notifyError(FIRST_KEY, FIRST_AGAIN_TITLE);
        }}
      >
        {NOTIFY_FIRST_AGAIN}
      </button>
      <button
        type="button"
        onClick={() => {
          notifyError(SECOND_KEY, SECOND_TITLE);
        }}
      >
        {NOTIFY_SECOND}
      </button>
      <button
        type="button"
        onClick={() => {
          notifyError(EMPTY_KEY, EMPTY_TITLE);
        }}
      >
        {NOTIFY_EMPTY_KEY}
      </button>
      <button
        type="button"
        onClick={() => {
          notifyError(EMPTY_KEY, EMPTY_AGAIN_TITLE);
        }}
      >
        {NOTIFY_EMPTY_KEY_AGAIN}
      </button>
      <button
        type="button"
        onClick={() => {
          dismiss(takeElementAt(ids, 0));
        }}
      >
        {DISMISS_FIRST_ID}
      </button>
      <button
        type="button"
        onClick={() => {
          dismissKey(FIRST_KEY);
        }}
      >
        {DISMISS_FIRST_KEY}
      </button>
      <button
        type="button"
        onClick={() => {
          dismissKey(EMPTY_KEY);
        }}
      >
        {DISMISS_EMPTY_KEY}
      </button>
      <ul aria-label={ITEMS}>
        {items.map((item) => (
          <li key={item.id}>{describeItem(item)}</li>
        ))}
      </ul>
      <ul aria-label={IDS}>
        {ids.map((id) => (
          <li key={id}>{id}</li>
        ))}
      </ul>
    </div>
  );
}

// The texts of a list's items, in order.
function listed(canvasElement: HTMLElement, name: string): (string | null)[] {
  const list = within(canvasElement).getByRole('list', { name });
  return within(list)
    .queryAllByRole('listitem')
    .map((item) => item.textContent);
}

// The store's items as the consumer lists them, oldest first.
function shownItems(canvasElement: HTMLElement): (string | null)[] {
  return listed(canvasElement, ITEMS);
}

async function click(canvasElement: HTMLElement, name: string): Promise<void> {
  await userEvent.click(within(canvasElement).getByRole('button', { name }));
}

const meta = {
  title: 'Hooks/useSnackbars',
  render: () => (
    <SnackbarsProvider>
      <SnackbarsCaller />
    </SnackbarsProvider>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

// The provider renders its children and nothing else: no items before notify;
// notify adds an item with its id, key, tone and title, and the provider shows
// no snackbar of its own.
export const NotifyAdds: Story = {
  play: async ({ canvasElement }) => {
    await expect(ONLY_CHILDREN).toBe(true);
    await expect(THE_TICKET_INTERFACE).toBe(true);
    await expect(NOTIFY_RETURNS_THE_ID).toBe(true);
    await expect(NOTIFY_TAKES_NO_ID).toBe(true);
    await expect(NOTIFY_KEY_IS_OPTIONAL).toBe(true);
    await expect(DISMISS_TAKES_AN_ID).toBe(true);
    await expect(DISMISS_KEY_TAKES_A_KEY).toBe(true);
    await expect(ITEM_ID_IS_A_STRING).toBe(true);
    await expect(ITEM_KEY_IS_OPTIONAL).toBe(true);

    await expect(
      within(canvasElement).getByRole('button', { name: NOTIFY_FIRST }),
      'the children',
    ).toBeVisible();
    await expect(shownItems(canvasElement), 'no items before notify').toEqual(
      [],
    );

    await click(canvasElement, NOTIFY_FIRST);

    await expect(shownItems(canvasElement)).toEqual([
      `snackbar-1 | ${FIRST_KEY} | error | ${FIRST_TITLE}`,
    ]);
    await expect(
      within(canvasElement).queryByRole('region', { name: REGION }),
      'no SnackbarHost from the provider',
    ).toBeNull();
    await expect(
      within(canvasElement).queryAllByRole('alert'),
      'no snackbar from the provider',
    ).toEqual([]);
  },
};

// A second notify with the same key replaces the item shown with it, as
// store.js does: the old one goes, the new one comes with its own id.
export const SameKeyReplaces: Story = {
  play: async ({ canvasElement }) => {
    await click(canvasElement, NOTIFY_FIRST);
    await click(canvasElement, NOTIFY_FIRST_AGAIN);

    await expect(shownItems(canvasElement)).toEqual([
      `snackbar-2 | ${FIRST_KEY} | error | ${FIRST_AGAIN_TITLE}`,
    ]);
  },
};

// A notify with another key stacks after the one shown, oldest first.
export const OtherKeyStacks: Story = {
  play: async ({ canvasElement }) => {
    await click(canvasElement, NOTIFY_FIRST);
    await click(canvasElement, NOTIFY_SECOND);

    await expect(shownItems(canvasElement)).toEqual([
      `snackbar-1 | ${FIRST_KEY} | error | ${FIRST_TITLE}`,
      `snackbar-2 | ${SECOND_KEY} | error | ${SECOND_TITLE}`,
    ]);
  },
};

// An empty key is no key (store.js filters with `t.key && ...`): two notifies
// with key "" stack and replace nothing.
export const EmptyKeyStacks: Story = {
  play: async ({ canvasElement }) => {
    await click(canvasElement, NOTIFY_EMPTY_KEY);
    await click(canvasElement, NOTIFY_EMPTY_KEY_AGAIN);

    await expect(shownItems(canvasElement)).toEqual([
      `snackbar-1 | ${EMPTY_KEY} | error | ${EMPTY_TITLE}`,
      `snackbar-2 | ${EMPTY_KEY} | error | ${EMPTY_AGAIN_TITLE}`,
    ]);
  },
};

// dismiss with an id notify returned removes that item and leaves the other.
export const DismissRemoves: Story = {
  play: async ({ canvasElement }) => {
    await click(canvasElement, NOTIFY_FIRST);
    await click(canvasElement, NOTIFY_SECOND);

    await click(canvasElement, DISMISS_FIRST_ID);

    await expect(shownItems(canvasElement)).toEqual([
      `snackbar-2 | ${SECOND_KEY} | error | ${SECOND_TITLE}`,
    ]);
  },
};

// dismissKey removes the item shown with that key and leaves the others.
export const DismissKeyRemoves: Story = {
  play: async ({ canvasElement }) => {
    await click(canvasElement, NOTIFY_SECOND);
    await click(canvasElement, NOTIFY_FIRST);

    await click(canvasElement, DISMISS_FIRST_KEY);

    await expect(shownItems(canvasElement)).toEqual([
      `snackbar-1 | ${SECOND_KEY} | error | ${SECOND_TITLE}`,
    ]);
  },
};

// An empty key is no key for dismissKey either: dismissKey("") matches
// nothing, so the item notified with key "" and the other both stay.
export const DismissEmptyKeyRemovesNothing: Story = {
  play: async ({ canvasElement }) => {
    await click(canvasElement, NOTIFY_EMPTY_KEY);
    await click(canvasElement, NOTIFY_SECOND);

    await click(canvasElement, DISMISS_EMPTY_KEY);

    await expect(shownItems(canvasElement)).toEqual([
      `snackbar-1 | ${EMPTY_KEY} | error | ${EMPTY_TITLE}`,
      `snackbar-2 | ${SECOND_KEY} | error | ${SECOND_TITLE}`,
    ]);
  },
};

// notify returns ids from a counter of its own provider: snackbar-1, then
// snackbar-2.
export const ReturnedIds: Story = {
  play: async ({ canvasElement }) => {
    await click(canvasElement, NOTIFY_FIRST);
    await click(canvasElement, NOTIFY_SECOND);

    await expect(listed(canvasElement, IDS)).toEqual([
      'snackbar-1',
      'snackbar-2',
    ]);
  },
};
