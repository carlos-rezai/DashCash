import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { SnackbarHost } from '../../components/SnackbarHost/SnackbarHost.tsx';
import {
  SnackbarsProvider,
  useSnackbars,
} from '../../hooks/useSnackbars/useSnackbars.tsx';
import { setViewport } from '../../test-support/setViewport/setViewport.ts';
import { AppSnackbars } from './AppSnackbars.tsx';

// The app-wide snackbar stack on screen (design log D6): AppSnackbars renders
// the existing SnackbarHost with the store's items, and its close buttons
// dismiss from the store. A small consumer inside the provider calls notify.

// The ticket's props: none. Typecheck fails when a prop is added.
const NO_PROPS: [keyof ComponentProps<typeof AppSnackbars>] extends [never]
  ? true
  : false = true;

// SnackbarHost's accessible name, and the name of each Snackbar's close
// button.
const REGION = 'Notifications';
const CLOSE = 'Dismiss';

// Invented error titles of two failed writes, each under its own key.
const SAVE_KEY = 'save';
const DELETE_KEY = 'delete';
const SAVE_TITLE = 'Couldn’t save Invented Giro';
const DELETE_TITLE = 'Couldn’t delete Invented Card';

// The consumer's buttons.
const NOTIFY_SAVE = 'Notify the save error';
const NOTIFY_DELETE = 'Notify the delete error';

// A window wide and tall enough for the 400 px host and two snackbars.
const WINDOW = { width: 1024, height: 768 };

function noop(): void {
  // A reference SnackbarHost is never clicked.
}

// A small consumer: one button per error snackbar.
function SnackbarsCaller() {
  const { notify } = useSnackbars();
  return (
    <div>
      <button
        type="button"
        onClick={() => {
          notify({ key: SAVE_KEY, tone: 'error', title: SAVE_TITLE });
        }}
      >
        {NOTIFY_SAVE}
      </button>
      <button
        type="button"
        onClick={() => {
          notify({ key: DELETE_KEY, tone: 'error', title: DELETE_TITLE });
        }}
      >
        {NOTIFY_DELETE}
      </button>
    </div>
  );
}

// The region SnackbarHost renders, and only one.
function theRegion(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByRole('region', { name: REGION });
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

// The titles of the snackbars the region shows, from the top; null for a
// snackbar with neither title.
function shownTitles(canvasElement: HTMLElement): (string | null)[] {
  return within(theRegion(canvasElement))
    .queryAllByRole('alert')
    .map(
      (alert) =>
        [SAVE_TITLE, DELETE_TITLE].find(
          (title) => within(alert).queryByText(title) !== null,
        ) ?? null,
    );
}

// A deep copy of the element without any id and the `url(#…)` references to
// them: useId makes an id unique to each render, so two renders only compare
// equal without them.
function withoutIds(element: Element): Element {
  const copy = element.cloneNode(true) as Element;
  for (const node of [copy, ...copy.querySelectorAll('*')]) {
    node.removeAttribute('id');
    for (const attribute of [...node.attributes]) {
      node.setAttribute(
        attribute.name,
        attribute.value.replace(/url\(#[^)]*\)/g, ''),
      );
    }
  }
  return copy;
}

async function click(canvasElement: HTMLElement, name: string): Promise<void> {
  await userEvent.click(within(canvasElement).getByRole('button', { name }));
}

const meta = {
  title: 'App/AppSnackbars',
  beforeEach: async () => {
    await setViewport(WINDOW.width, WINDOW.height);
  },
  render: () => (
    <>
      <SnackbarsProvider>
        <SnackbarsCaller />
        <AppSnackbars />
      </SnackbarsProvider>
      <div hidden data-testid="reference-host">
        <SnackbarHost
          items={[{ id: 'snackbar-1', tone: 'error', title: SAVE_TITLE }]}
          onDismiss={noop}
        />
      </div>
    </>
  ),
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

// An empty Notifications region before notify; notify shows an error snackbar
// with its title there, as SnackbarHost shows that item.
export const NotifyShowsError: Story = {
  play: async ({ canvasElement }) => {
    await expect(NO_PROPS).toBe(true);

    await expect(
      theRegion(canvasElement).textContent,
      'an empty region before notify',
    ).toBe('');

    await click(canvasElement, NOTIFY_SAVE);

    await expect(shownTitles(canvasElement)).toEqual([SAVE_TITLE]);
    const reference =
      within(canvasElement).getByTestId('reference-host').firstElementChild;
    await expect(
      reference !== null &&
        withoutIds(theRegion(canvasElement)).isEqualNode(withoutIds(reference)),
      'the SnackbarHost with the error snackbar, its title and a close button',
    ).toBe(true);
  },
};

// A snackbar's close button removes it from the store and leaves the other.
export const CloseButtonRemoves: Story = {
  play: async ({ canvasElement }) => {
    await click(canvasElement, NOTIFY_SAVE);
    await click(canvasElement, NOTIFY_DELETE);
    await expect(shownTitles(canvasElement), 'both snackbars').toEqual([
      SAVE_TITLE,
      DELETE_TITLE,
    ]);

    await userEvent.click(
      within(theSnackbar(canvasElement, SAVE_TITLE)).getByRole('button', {
        name: CLOSE,
      }),
    );

    await expect(shownTitles(canvasElement)).toEqual([DELETE_TITLE]);
  },
};
