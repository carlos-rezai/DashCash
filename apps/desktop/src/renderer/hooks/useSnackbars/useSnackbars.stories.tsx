import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import type { SnackbarItem } from '../../components/index.ts';
import { Snackbar } from '../../components/Snackbar/Snackbar.tsx';
import { setViewport } from '../../test-support/setViewport/setViewport.ts';
import { stripIds } from '../../test-support/stripIds/stripIds.ts';
import { takeElementAt } from '../../test-support/takeElementAt/takeElementAt.ts';
import { SnackbarsProvider, useSnackbars } from './useSnackbars.tsx';

// The proof of the app-wide snackbar store: a small consumer inside the
// provider calls notify, dismiss and dismissKey from its buttons and lists the
// ids notify returned; the provider shows the snackbars in the existing
// SnackbarHost, the region named "Notifications".

// The ticket's interface: notify takes a SnackbarItem without its id plus an
// optional key and returns the id; dismiss takes an id, dismissKey a key.
// Typecheck fails when a function goes, one is added, or a type changes.
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type Notified = Omit<SnackbarItem, 'id'> & { key?: string };
const THE_TICKET_INTERFACE: Equal<
  ReturnType<typeof useSnackbars>,
  {
    notify: (item: Notified) => string;
    dismiss: (id: string) => void;
    dismissKey: (key: string) => void;
  }
> = true;

// SnackbarHost's accessible name, and the name of each Snackbar's close
// button.
const REGION = 'Notifications';
const CLOSE = 'Dismiss';

// Invented error titles: two under the key "first", one under "second".
const FIRST_KEY = 'first';
const SECOND_KEY = 'second';
const FIRST_TITLE = 'Couldn’t save Invented Giro';
const FIRST_AGAIN_TITLE = 'Couldn’t save Invented Giro again';
const SECOND_TITLE = 'Couldn’t delete Invented Card';
const TITLES = [FIRST_TITLE, FIRST_AGAIN_TITLE, SECOND_TITLE];

// The consumer's buttons and the list of returned ids.
const NOTIFY_FIRST = 'Notify first';
const NOTIFY_FIRST_AGAIN = 'Notify first again';
const NOTIFY_SECOND = 'Notify second';
const DISMISS_FIRST_ID = 'Dismiss the first id';
const DISMISS_FIRST_KEY = 'Dismiss the first key';
const IDS = 'Returned ids';

// A window wide and tall enough for the 400 px host and two snackbars.
const WINDOW = { width: 1024, height: 768 };

function noop(): void {
  // A reference Snackbar is never clicked.
}

// A small consumer: one button per call, and the ids notify returned, in
// order.
function SnackbarsCaller() {
  const { notify, dismiss, dismissKey } = useSnackbars();
  const [ids, setIds] = useState<string[]>([]);

  const notifyError = (key: string, title: string) => {
    const id = notify({ key, tone: 'error', title });
    setIds((shown) => [...shown, id]);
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
      <ul aria-label={IDS}>
        {ids.map((id) => (
          <li key={id}>{id}</li>
        ))}
      </ul>
    </div>
  );
}

// The region SnackbarHost renders.
function theRegion(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByRole('region', { name: REGION });
}

// The titles of the snackbars the region shows, from the top; null for a
// snackbar with none of the known titles.
function shownTitles(canvasElement: HTMLElement): (string | null)[] {
  return within(theRegion(canvasElement))
    .queryAllByRole('alert')
    .map(
      (alert) =>
        TITLES.find((title) => within(alert).queryByText(title) !== null) ??
        null,
    );
}

// The snackbar in the region that shows this title.
function theSnackbar(canvasElement: HTMLElement, title: string): HTMLElement {
  const snackbar = within(theRegion(canvasElement))
    .getByText(title)
    .closest<HTMLElement>('[role="alert"]');
  if (snackbar === null) {
    throw new Error(`no alert around ${title}`);
  }
  return snackbar;
}

async function click(canvasElement: HTMLElement, name: string): Promise<void> {
  await userEvent.click(within(canvasElement).getByRole('button', { name }));
}

const meta = {
  title: 'Hooks/useSnackbars',
  beforeEach: async () => {
    await setViewport(WINDOW.width, WINDOW.height);
  },
  render: () => (
    <>
      <SnackbarsProvider>
        <SnackbarsCaller />
      </SnackbarsProvider>
      <div hidden data-testid="reference-first">
        <Snackbar tone="error" title={FIRST_TITLE} onClose={noop} />
      </div>
    </>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

// The provider renders its children and an empty Notifications region; notify
// shows an error snackbar with its title in that region, as the Snackbar
// shows it with a close button.
export const NotifyShowsError: Story = {
  play: async ({ canvasElement }) => {
    await expect(THE_TICKET_INTERFACE).toBe(true);

    await expect(
      within(canvasElement).getByRole('button', { name: NOTIFY_FIRST }),
      'the children',
    ).toBeVisible();
    await expect(
      theRegion(canvasElement).textContent,
      'an empty region before notify',
    ).toBe('');

    await click(canvasElement, NOTIFY_FIRST);

    await expect(shownTitles(canvasElement)).toEqual([FIRST_TITLE]);
    const reference =
      within(canvasElement).getByTestId('reference-first').firstElementChild;
    await expect(
      reference !== null &&
        stripIds(theSnackbar(canvasElement, FIRST_TITLE).outerHTML) ===
          stripIds(reference.outerHTML),
      'the error Snackbar with its title and a close button',
    ).toBe(true);
  },
};

// A second notify with the same key replaces the snackbar shown with it.
export const SameKeyReplaces: Story = {
  play: async ({ canvasElement }) => {
    await click(canvasElement, NOTIFY_FIRST);
    await click(canvasElement, NOTIFY_FIRST_AGAIN);

    await expect(shownTitles(canvasElement)).toEqual([FIRST_AGAIN_TITLE]);
  },
};

// A notify with another key stacks below the one shown.
export const OtherKeyStacks: Story = {
  play: async ({ canvasElement }) => {
    await click(canvasElement, NOTIFY_FIRST);
    await click(canvasElement, NOTIFY_SECOND);

    await expect(shownTitles(canvasElement)).toEqual([
      FIRST_TITLE,
      SECOND_TITLE,
    ]);
  },
};

// A snackbar's close button removes it and leaves the other.
export const CloseButtonDismisses: Story = {
  play: async ({ canvasElement }) => {
    await click(canvasElement, NOTIFY_FIRST);
    await click(canvasElement, NOTIFY_SECOND);

    await userEvent.click(
      within(theSnackbar(canvasElement, FIRST_TITLE)).getByRole('button', {
        name: CLOSE,
      }),
    );

    await expect(shownTitles(canvasElement)).toEqual([SECOND_TITLE]);
  },
};

// dismiss with an id notify returned removes that snackbar and leaves the
// other.
export const DismissRemoves: Story = {
  play: async ({ canvasElement }) => {
    await click(canvasElement, NOTIFY_FIRST);
    await click(canvasElement, NOTIFY_SECOND);

    await click(canvasElement, DISMISS_FIRST_ID);

    await expect(shownTitles(canvasElement)).toEqual([SECOND_TITLE]);
  },
};

// dismissKey removes the snackbar shown with that key and leaves the others.
export const DismissKeyRemoves: Story = {
  play: async ({ canvasElement }) => {
    await click(canvasElement, NOTIFY_FIRST);
    await click(canvasElement, NOTIFY_SECOND);

    await click(canvasElement, DISMISS_FIRST_KEY);

    await expect(shownTitles(canvasElement)).toEqual([SECOND_TITLE]);
  },
};

// notify returns ids from a counter of its own provider: snackbar-1, then
// snackbar-2.
export const ReturnedIds: Story = {
  play: async ({ canvasElement }) => {
    await click(canvasElement, NOTIFY_FIRST);
    await click(canvasElement, NOTIFY_SECOND);

    const list = within(canvasElement).getByRole('list', { name: IDS });
    await expect(
      within(list)
        .queryAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['snackbar-1', 'snackbar-2']);
  },
};
