import { useState, type ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { holdTimers } from '../../test-support/holdTimers/holdTimers.ts';
import { takeElementAt } from '../../test-support/takeElementAt/takeElementAt.ts';
import { waitTwoFrames } from '../../test-support/waitTwoFrames/waitTwoFrames.ts';
import { SnackbarsProvider, useSnackbars } from './useSnackbars.tsx';

// The proof of the app-wide snackbar store: a small consumer inside the
// provider calls notify, dismiss and dismissKey from its buttons and lists the
// store's items as plain text, and the ids notify returned. The store imports
// nothing from components/ or above (design log D6), and neither does this
// file: the host's rendering is proved by App/AppSnackbars.

// The ticket's interface: the provider takes only its children and an optional
// startTimer; the hook returns items, notify, dismiss and dismissKey and
// nothing else. notify takes an item without its id plus an optional key and an
// optional autoHide and returns the id; dismiss takes an id, dismissKey a key;
// each item carries its id and its key.
// Typecheck fails when a function goes, one is added, or a type changes.
type Exactly<Actual, Expected> = [Actual] extends [Expected]
  ? [Expected] extends [Actual]
    ? true
    : false
  : false;
type Store = ReturnType<typeof useSnackbars>;
type Notified = Parameters<Store['notify']>[0];
type Item = Store['items'][number];
type ProviderProps = ComponentProps<typeof SnackbarsProvider>;
// Nothing but the children, apart from startTimer, which the next two pin.
const ONLY_CHILDREN: Exactly<
  Exclude<keyof ProviderProps, 'startTimer'>,
  'children'
> = true;
const START_TIMER_RETURNS_ITS_STOP: Exactly<
  Required<ProviderProps>['startTimer'],
  (run: () => void, delay: number) => () => void
> = true;
const START_TIMER_IS_OPTIONAL: object extends Pick<ProviderProps, 'startTimer'>
  ? true
  : false = true;
const AUTO_HIDE_IS_A_NUMBER: Exactly<Required<Notified>['autoHide'], number> =
  true;
const AUTO_HIDE_IS_OPTIONAL: object extends Pick<Notified, 'autoHide'>
  ? true
  : false = true;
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

// Snackbars that hide themselves. Three different times, so that a story can
// tell whose timer started; the short one is for the browser's own timer.
const AUTO_HIDE = 4000;
const AUTO_HIDE_AGAIN = 5000;
const SHORT_AUTO_HIDE = 5;

// One button per notify: under the first key with a time, with another time and
// without one; under the second key with and without a time.
const TIMED = 'Notify first with a time';
const TIMED_AGAIN = 'Notify first again with another time';
const UNTIMED_AGAIN = 'Notify first again without a time';
const OTHER_TIMED = 'Notify second with a time';
const OTHER_UNTIMED = 'Notify second without a time';
const SHORT_TIMED = 'Notify first with a short time';
const LEAVE = 'Take the provider away';
const CALLS: { label: string; item: Notified }[] = [
  {
    label: TIMED,
    item: {
      key: FIRST_KEY,
      tone: 'success',
      title: FIRST_TITLE,
      autoHide: AUTO_HIDE,
    },
  },
  {
    label: TIMED_AGAIN,
    item: {
      key: FIRST_KEY,
      tone: 'success',
      title: FIRST_AGAIN_TITLE,
      autoHide: AUTO_HIDE_AGAIN,
    },
  },
  {
    label: UNTIMED_AGAIN,
    item: { key: FIRST_KEY, tone: 'success', title: FIRST_AGAIN_TITLE },
  },
  {
    label: OTHER_TIMED,
    item: {
      key: SECOND_KEY,
      tone: 'success',
      title: SECOND_TITLE,
      autoHide: AUTO_HIDE_AGAIN,
    },
  },
  {
    label: OTHER_UNTIMED,
    item: { key: SECOND_KEY, tone: 'success', title: SECOND_TITLE },
  },
  {
    label: SHORT_TIMED,
    item: {
      key: FIRST_KEY,
      tone: 'success',
      title: FIRST_TITLE,
      autoHide: SHORT_AUTO_HIDE,
    },
  },
];

// The snackbars of those calls, as the consumer lists them.
const FIRST_SHOWN = `snackbar-1 | ${FIRST_KEY} | success | ${FIRST_TITLE}`;
const FIRST_AGAIN_SHOWN = `snackbar-2 | ${FIRST_KEY} | success | ${FIRST_AGAIN_TITLE}`;
const SECOND_SHOWN = `snackbar-2 | ${SECOND_KEY} | success | ${SECOND_TITLE}`;

// The consumer of these stories: a button per call, the two dismissals, the
// store's items and the ids notify returned.
function AutoHideCaller() {
  const { items, notify, dismiss, dismissKey } = useSnackbars();
  const [ids, setIds] = useState<string[]>([]);
  return (
    <div>
      {CALLS.map(({ label, item }) => (
        <button
          key={label}
          type="button"
          onClick={() => {
            const id = notify(item);
            setIds((returned) => [...returned, id]);
          }}
        >
          {label}
        </button>
      ))}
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

// The consumer inside a provider with the timers a story holds, and a button
// that takes the provider away.
function HeldSnackbars({
  startTimer,
}: {
  startTimer: ReturnType<typeof holdTimers>['startTimer'];
}) {
  const [open, setOpen] = useState(true);
  return (
    <div>
      {open ? (
        <SnackbarsProvider startTimer={startTimer}>
          <AutoHideCaller />
        </SnackbarsProvider>
      ) : null}
      <button
        type="button"
        onClick={() => {
          setOpen(false);
        }}
      >
        {LEAVE}
      </button>
    </div>
  );
}

type HeldTimers = ReturnType<typeof holdTimers>['timers'];

// The delays the timers were started with, in order.
function startedDelays(timers: HeldTimers): number[] {
  return timers.map((timer) => timer.delay);
}

// Whether each timer was stopped, in the order they started.
function stoppedTimers(timers: HeldTimers): boolean[] {
  return timers.map((timer) => timer.stopped);
}

// Lets the time of one timer be over and waits for what it changes on screen.
async function runTimer(timers: HeldTimers, index: number): Promise<void> {
  takeElementAt(timers, index).run();
  await waitTwoFrames();
}

// The timer gets exactly the autoHide given; the snackbar shows until it runs
// and is gone after it.
export const AutoHideHides: Story = {
  play: async ({ canvasElement, mount }) => {
    const { startTimer, timers } = holdTimers();
    await mount(<HeldSnackbars startTimer={startTimer} />);
    await expect(START_TIMER_RETURNS_ITS_STOP).toBe(true);
    await expect(START_TIMER_IS_OPTIONAL).toBe(true);
    await expect(AUTO_HIDE_IS_A_NUMBER).toBe(true);
    await expect(AUTO_HIDE_IS_OPTIONAL).toBe(true);

    await click(canvasElement, TIMED);

    await expect(startedDelays(timers)).toEqual([AUTO_HIDE]);
    await expect(shownItems(canvasElement), 'before its time is over').toEqual([
      FIRST_SHOWN,
    ]);

    await runTimer(timers, 0);

    await expect(shownItems(canvasElement), 'after its time').toEqual([]);
  },
};

// Only the snackbar whose time is over goes: another one with a time of its own
// stays.
export const AutoHideHidesOnlyItsOwn: Story = {
  play: async ({ canvasElement, mount }) => {
    const { startTimer, timers } = holdTimers();
    await mount(<HeldSnackbars startTimer={startTimer} />);
    await click(canvasElement, TIMED);
    await click(canvasElement, OTHER_TIMED);
    await expect(startedDelays(timers)).toEqual([AUTO_HIDE, AUTO_HIDE_AGAIN]);

    await runTimer(timers, 0);

    await expect(shownItems(canvasElement)).toEqual([SECOND_SHOWN]);
  },
};

// A notify without autoHide starts no timer, and its snackbar stays when the
// one with a time goes.
export const NoAutoHideStartsNoTimer: Story = {
  play: async ({ canvasElement, mount }) => {
    const { startTimer, timers } = holdTimers();
    await mount(<HeldSnackbars startTimer={startTimer} />);
    await click(canvasElement, TIMED);
    await click(canvasElement, OTHER_UNTIMED);

    await expect(startedDelays(timers), 'only the timed one').toEqual([
      AUTO_HIDE,
    ]);

    await runTimer(timers, 0);

    await expect(shownItems(canvasElement)).toEqual([SECOND_SHOWN]);
  },
};

// A snackbar replaced under its key takes its timer with it: that timer is
// stopped, and even a late run leaves the new one, which goes with its own.
export const ReplacedKeepsItsOwnTime: Story = {
  play: async ({ canvasElement, mount }) => {
    const { startTimer, timers } = holdTimers();
    await mount(<HeldSnackbars startTimer={startTimer} />);
    await click(canvasElement, TIMED);
    await click(canvasElement, TIMED_AGAIN);

    await expect(startedDelays(timers)).toEqual([AUTO_HIDE, AUTO_HIDE_AGAIN]);
    await expect(stoppedTimers(timers), 'only the old one').toEqual([
      true,
      false,
    ]);

    await runTimer(timers, 0);
    await expect(shownItems(canvasElement), 'after the old time').toEqual([
      FIRST_AGAIN_SHOWN,
    ]);

    await runTimer(timers, 1);
    await expect(shownItems(canvasElement), 'after its own time').toEqual([]);
  },
};

// A snackbar without autoHide that replaces a timed one stops the old timer,
// starts none and stays.
export const ReplacedWithoutAutoHideStays: Story = {
  play: async ({ canvasElement, mount }) => {
    const { startTimer, timers } = holdTimers();
    await mount(<HeldSnackbars startTimer={startTimer} />);
    await click(canvasElement, TIMED);
    await click(canvasElement, UNTIMED_AGAIN);

    await expect(startedDelays(timers), 'only the old one').toEqual([
      AUTO_HIDE,
    ]);
    await expect(stoppedTimers(timers)).toEqual([true]);

    await runTimer(timers, 0);
    await expect(shownItems(canvasElement), 'after the old time').toEqual([
      FIRST_AGAIN_SHOWN,
    ]);
  },
};

// A snackbar dismissed by its id before its time stops its timer and no other.
export const DismissStopsTheTimer: Story = {
  play: async ({ canvasElement, mount }) => {
    const { startTimer, timers } = holdTimers();
    await mount(<HeldSnackbars startTimer={startTimer} />);
    await click(canvasElement, TIMED);
    await click(canvasElement, OTHER_TIMED);
    await expect(stoppedTimers(timers), 'before the dismissal').toEqual([
      false,
      false,
    ]);

    await click(canvasElement, DISMISS_FIRST_ID);

    await expect(stoppedTimers(timers), 'after the dismissal').toEqual([
      true,
      false,
    ]);
  },
};

// A snackbar dismissed by its key before its time stops its timer and no other.
export const DismissKeyStopsTheTimer: Story = {
  play: async ({ canvasElement, mount }) => {
    const { startTimer, timers } = holdTimers();
    await mount(<HeldSnackbars startTimer={startTimer} />);
    await click(canvasElement, TIMED);
    await click(canvasElement, OTHER_TIMED);
    await expect(stoppedTimers(timers), 'before the dismissal').toEqual([
      false,
      false,
    ]);

    await click(canvasElement, DISMISS_FIRST_KEY);

    await expect(stoppedTimers(timers), 'after the dismissal').toEqual([
      true,
      false,
    ]);
  },
};

// When the provider goes, every timer still waiting is stopped.
export const ProviderGoneStopsTheTimers: Story = {
  play: async ({ canvasElement, mount }) => {
    const { startTimer, timers } = holdTimers();
    await mount(<HeldSnackbars startTimer={startTimer} />);
    await click(canvasElement, TIMED);
    await click(canvasElement, OTHER_TIMED);
    await expect(stoppedTimers(timers), 'with the provider').toEqual([
      false,
      false,
    ]);

    await click(canvasElement, LEAVE);

    await expect(stoppedTimers(timers), 'without the provider').toEqual([
      true,
      true,
    ]);
  },
};

// Without a startTimer the browser's own timer runs: the one story that lets a
// time pass, a few milliseconds. The returned id proves the snackbar was there,
// since it may be gone before the story can look.
export const DefaultTimerHides: Story = {
  render: () => (
    <SnackbarsProvider>
      <AutoHideCaller />
    </SnackbarsProvider>
  ),
  play: async ({ canvasElement }) => {
    await click(canvasElement, SHORT_TIMED);
    await expect(listed(canvasElement, IDS)).toEqual(['snackbar-1']);

    await waitFor(async () => {
      await expect(shownItems(canvasElement)).toEqual([]);
    });
  },
};
