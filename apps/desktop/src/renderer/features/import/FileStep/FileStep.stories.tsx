import type { ComponentProps } from 'react';
import type { Account } from '@dashcash/contract';
import { toCents } from '@dashcash/domain/money/cents/cents';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, mocked, userEvent, within } from 'storybook/test';
import { Card } from '../../../components/Card/Card.tsx';
import {
  createSampleFile,
  KNOWN_BANK_PREVIEW,
} from '../../../test-support/fakeImport/fakeImport.ts';
import { SAMPLE_ACCOUNTS } from '../../../test-support/fakeAccounts/fakeAccounts.ts';
import { findReference } from '../../../test-support/findReference/findReference.ts';
import { readTexts } from '../../../test-support/readTexts/readTexts.ts';
import { setViewport } from '../../../test-support/setViewport/setViewport.ts';
import { FileStep } from './FileStep.tsx';

// ImportWizard.dc.html, the grid of the first step: 5 to 7 parts of the width
// that --space-6 between the cards leaves.
const COLUMN_GAP = 20.4;
const LEFT_SHARE = 5 / 12;
// The Card's 1 px border and its padding lg, --space-6; the gap below its
// header, --space-3.
const CARD_INSET = 21.4;
const HEADER_GAP = 10.2;
// The least height of the drop zone and the slot.
const ZONE_HEIGHT = 190;

const WIDE = { width: 1160, height: 1000 };
const NARROW = { width: 520, height: 1000 };

const KICKER = 'Step 1';
const ACCOUNT_TITLE = 'Target account';
const FILE_TITLE = 'CSV file';
const REMOVE = 'Remove';

const KNOWN_BANK = KNOWN_BANK_PREVIEW.profileName;
const SAMPLE_FILE = {
  name: 'Umsaetze_Sparkasse_Giro_2026-10-25.csv',
  size: createSampleFile().size,
};

// An invented name without a place to break at, wider than either column of a
// narrow window, as an account's and as a profile's.
const LONG_NAME = 'Sondertilgungsvereinbarungsübersicht';
const LONG_ACCOUNT: Account = {
  id: 'unbroken',
  name: LONG_NAME,
  type: 'mortgage',
  balanceToday: toCents(1_250_000),
  goal: toCents(40_000),
  settledFrom: null,
  lastImport: null,
};

// The ticket's seven props, each required, and no other. Typecheck fails when
// one is missing, turns optional or changes its type, or when another is added.
type FileStepProps = ComponentProps<typeof FileStep>;
type ListedProps = {
  accounts: Account[];
  accountId: string | null;
  file: { name: string; size: number } | null;
  profileName: string | null;
  onAccount: (accountId: string) => void;
  onFile: (file: File) => void;
  onRemove: () => void;
};
type Exactly<Actual, Expected> = [Actual] extends [Expected]
  ? [Expected] extends [Actual]
    ? true
    : false
  : false;
const ONLY_THE_LISTED_PROPS: Exactly<keyof FileStepProps, keyof ListedProps> =
  true;
const THE_LISTED_TYPES: Exactly<FileStepProps, ListedProps> = true;

function boxOf(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

function theHolder(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByTestId('holder');
}

// The one Card with padding lg that holds this title.
function theCard(canvasElement: HTMLElement, title: string): HTMLElement {
  const frame = findReference(canvasElement, 'card-reference').cloneNode(false);
  const cards = [
    ...theHolder(canvasElement).querySelectorAll<HTMLElement>('*'),
  ].filter(
    (element) =>
      element.cloneNode(false).isEqualNode(frame) &&
      within(element).queryByText(title) !== null,
  );
  const [card] = cards;
  if (card === undefined || cards.length > 1) {
    throw new Error(`${String(cards.length)} cards "${title}" instead of one`);
  }
  return card;
}

function accountCard(canvasElement: HTMLElement): HTMLElement {
  return theCard(canvasElement, ACCOUNT_TITLE);
}

function fileCard(canvasElement: HTMLElement): HTMLElement {
  return theCard(canvasElement, FILE_TITLE);
}

// The names of the tiles shown as chosen.
function chosenNames(canvasElement: HTMLElement): (string | undefined)[] {
  return within(accountCard(canvasElement))
    .queryAllByRole('button', { pressed: true })
    .map((tile) => readTexts(tile)[0]);
}

// The drop zone: without a file, its card's only button.
function theZone(canvasElement: HTMLElement): Element {
  return within(fileCard(canvasElement)).getByRole('button');
}

function removeButton(canvasElement: HTMLElement): HTMLElement {
  return within(fileCard(canvasElement)).getByRole('button', { name: REMOVE });
}

// The File card's input, which no role finds because it is hidden.
function theInput(canvasElement: HTMLElement): HTMLInputElement {
  const input =
    fileCard(canvasElement).querySelector<HTMLInputElement>(
      'input[type="file"]',
    );
  if (input === null) {
    throw new Error('no file input');
  }
  return input;
}

// The slot: the smallest element around both the file's name and Remove.
function theSlot(canvasElement: HTMLElement): Element {
  const remove = removeButton(canvasElement);
  let slot: Element | null = within(fileCard(canvasElement)).getByText(
    SAMPLE_FILE.name,
  );
  while (slot !== null && !slot.contains(remove)) {
    slot = slot.parentElement;
  }
  if (slot === null) {
    throw new Error('no slot around the name and Remove');
  }
  return slot;
}

// The Target account card at the left edge, the File card at the right one,
// 20,4 px apart; what is left of the width is shared 5 to 7.
async function expectColumns(canvasElement: HTMLElement): Promise<void> {
  const step = boxOf(theHolder(canvasElement));
  const left = boxOf(accountCard(canvasElement));
  const right = boxOf(fileCard(canvasElement));
  const shared = step.width - COLUMN_GAP;
  await expect(right.top, 'side by side').toBeCloseTo(left.top, 1);
  await expect(left.left, 'accounts at the left').toBeCloseTo(step.left, 1);
  await expect(right.right, 'file at the right').toBeCloseTo(step.right, 1);
  await expect(right.left - left.right, 'column gap').toBeCloseTo(
    COLUMN_GAP,
    1,
  );
  await expect(left.width, 'five parts').toBeCloseTo(shared * LEFT_SHARE, 1);
}

async function expectEquallyHigh(canvasElement: HTMLElement): Promise<void> {
  const left = boxOf(accountCard(canvasElement));
  const right = boxOf(fileCard(canvasElement));
  await expect(right.top, 'the same top').toBeCloseTo(left.top, 1);
  await expect(right.bottom, 'the same bottom').toBeCloseTo(left.bottom, 1);
}

// The zone or the slot takes all of the File card below its title and inside
// its padding.
async function expectFillsFileCard(
  canvasElement: HTMLElement,
  part: Element,
): Promise<void> {
  const card = fileCard(canvasElement);
  const outer = boxOf(card);
  const title = boxOf(within(card).getByText(FILE_TITLE));
  const inner = boxOf(part);
  await expect(inner.top - title.bottom, 'below the title').toBeCloseTo(
    HEADER_GAP,
    1,
  );
  await expect(inner.left - outer.left, 'to the left').toBeCloseTo(
    CARD_INSET,
    1,
  );
  await expect(outer.right - inner.right, 'to the right').toBeCloseTo(
    CARD_INSET,
    1,
  );
  await expect(outer.bottom - inner.bottom, 'to the bottom').toBeCloseTo(
    CARD_INSET,
    1,
  );
}

const meta = {
  title: 'Features/FileStep',
  component: FileStep,
  args: {
    accounts: SAMPLE_ACCOUNTS,
    accountId: 'sparkasse',
    file: null,
    profileName: null,
    onAccount: fn(),
    onFile: fn(),
    onRemove: fn(),
  },
  render: (args) => (
    <>
      <div data-testid="holder">
        <FileStep {...args} />
      </div>
      <div data-testid="card-reference" hidden>
        <Card padding="lg">{null}</Card>
      </div>
    </>
  ),
  beforeEach: async () => {
    await setViewport(WIDE.width, WIDE.height);
  },
} satisfies Meta<typeof FileStep>;

export default meta;

type Story = StoryObj<typeof meta>;

// The five sample accounts, the second chosen, beside the empty File card.
export const Empty: Story = {
  play: async ({ canvasElement }) => {
    await expect(ONLY_THE_LISTED_PROPS).toBe(true);
    await expect(THE_LISTED_TYPES).toBe(true);

    await expect(readTexts(accountCard(canvasElement)), 'accounts').toEqual([
      KICKER,
      ACCOUNT_TITLE,
      'Postbank Giro',
      'Income',
      'Sparkasse Giro',
      'Spending',
      'Renault Bank Tagesgeld',
      'Savings',
      'Visa Card',
      'Credit card',
      'Darlehen',
      'Mortgage',
    ]);
    await expect(chosenNames(canvasElement), 'the chosen one').toEqual([
      'Sparkasse Giro',
    ]);
    await expect(readTexts(fileCard(canvasElement)), 'no file').toEqual([
      KICKER,
      FILE_TITLE,
      'Drop a bank CSV here',
      'or click to choose a file · any date range, overlaps are fine',
    ]);
  },
};

// Another account chosen, and a file of a known bank: its name, its size and
// the profile's name.
export const ChosenFile: Story = {
  args: { accountId: 'card', file: SAMPLE_FILE, profileName: KNOWN_BANK },
  play: async ({ canvasElement }) => {
    await expect(chosenNames(canvasElement), 'the chosen one').toEqual([
      'Visa Card',
    ]);
    await expect(readTexts(fileCard(canvasElement)), 'the file').toEqual([
      KICKER,
      FILE_TITLE,
      SAMPLE_FILE.name,
      '8,4 KB · header row read',
      'Sparkasse CSV-CAMT V2 detected',
      'Replace file',
      REMOVE,
    ]);
  },
};

export const WideColumns: Story = {
  play: async ({ canvasElement }) => {
    await expectColumns(canvasElement);
  },
};

export const NarrowColumns: Story = {
  play: async ({ canvasElement }) => {
    await setViewport(NARROW.width, NARROW.height);
    await expectColumns(canvasElement);
  },
};

// A name wider than its column, in either card, leaves the columns 5 to 7.
export const LongNames: Story = {
  args: {
    accounts: [LONG_ACCOUNT],
    accountId: LONG_ACCOUNT.id,
    file: SAMPLE_FILE,
    profileName: LONG_NAME,
  },
  play: async ({ canvasElement }) => {
    await setViewport(NARROW.width, NARROW.height);
    await expectColumns(canvasElement);
  },
};

// Five accounts need more height than the drop zone's least: the File card is
// as high as they make the Target account card, and its zone grows with it.
export const FiveAccountsHeight: Story = {
  play: async ({ canvasElement }) => {
    await expectEquallyHigh(canvasElement);
    const zone = theZone(canvasElement);
    await expect(boxOf(zone).height, 'a grown zone').toBeGreaterThan(
      ZONE_HEIGHT + 1,
    );
    await expectFillsFileCard(canvasElement, zone);
  },
};

// Without accounts the File card gives the height, its zone 190 px high, and
// the Target account card, with its titles alone, is as high.
export const NoAccountsHeight: Story = {
  args: { accounts: [], accountId: '' },
  play: async ({ canvasElement }) => {
    await expect(readTexts(accountCard(canvasElement)), 'no account').toEqual([
      KICKER,
      ACCOUNT_TITLE,
    ]);
    await expectEquallyHigh(canvasElement);
    const zone = theZone(canvasElement);
    await expect(boxOf(zone).height, 'the least zone').toBeCloseTo(
      ZONE_HEIGHT,
      1,
    );
    await expectFillsFileCard(canvasElement, zone);
  },
};

// With accounts and none chosen: no tile is marked, and the drop zone takes a
// file.
export const NoneChosen: Story = {
  args: { accountId: null },
  play: async ({ canvasElement }) => {
    await expect(
      within(accountCard(canvasElement)).queryAllByRole('button'),
      'five tiles',
    ).toHaveLength(SAMPLE_ACCOUNTS.length);
    await expect(chosenNames(canvasElement), 'none chosen').toEqual([]);
    await expect(theZone(canvasElement), 'the zone').toBeEnabled();
  },
};

// A file without a chosen account: it can still be replaced.
export const NoneChosenWithFile: Story = {
  args: { accountId: null, file: SAMPLE_FILE },
  play: async ({ args, canvasElement }) => {
    await expect(chosenNames(canvasElement), 'none chosen').toEqual([]);
    await userEvent.upload(theInput(canvasElement), createSampleFile());
    await expect(args.onFile).toHaveBeenCalledTimes(1);
  },
};

// Without any account there is nowhere to import into: the drop zone takes no
// file.
export const NoAccountsDisabled: Story = {
  args: { accounts: [], accountId: null },
  play: async ({ canvasElement }) => {
    await expect(theZone(canvasElement), 'the zone').toBeDisabled();
  },
};

// A chosen file's slot grows beside the five accounts as the zone does.
export const SlotHeight: Story = {
  args: { file: SAMPLE_FILE },
  play: async ({ canvasElement }) => {
    await expectEquallyHigh(canvasElement);
    const slot = theSlot(canvasElement);
    await expect(boxOf(slot).height, 'a grown slot').toBeGreaterThan(
      ZONE_HEIGHT + 1,
    );
    await expectFillsFileCard(canvasElement, slot);
  },
};

// A click on another account reports its id once, and nothing else.
export const ChooseAccount: Story = {
  play: async ({ args, canvasElement }) => {
    await userEvent.click(
      within(accountCard(canvasElement)).getByRole('button', {
        name: /Visa Card/,
      }),
    );
    await expect(args.onAccount).toHaveBeenCalledTimes(1);
    await expect(args.onAccount).toHaveBeenCalledWith('card');
    await expect(args.onFile).toHaveBeenCalledTimes(0);
    await expect(args.onRemove).toHaveBeenCalledTimes(0);
  },
};

// The file chosen in the dialog is reported once, by identity: two File objects
// always compare equal.
export const ChooseFile: Story = {
  play: async ({ args, canvasElement }) => {
    const input =
      fileCard(canvasElement).querySelector<HTMLInputElement>(
        'input[type="file"]',
      );
    if (input === null) {
      throw new Error('no file input');
    }
    const file = createSampleFile();
    await userEvent.upload(input, file);
    const reported = mocked(args.onFile).mock.calls.map(
      ([chosen]): unknown => chosen,
    );
    await expect(reported.length, 'reported once').toBe(1);
    await expect(reported[0] === file, 'the chosen file').toBe(true);
    await expect(args.onAccount).toHaveBeenCalledTimes(0);
    await expect(args.onRemove).toHaveBeenCalledTimes(0);
  },
};

// Remove reports once, and nothing else.
export const RemoveFile: Story = {
  args: { file: SAMPLE_FILE },
  play: async ({ args, canvasElement }) => {
    await userEvent.click(removeButton(canvasElement));
    await expect(args.onRemove).toHaveBeenCalledTimes(1);
    await expect(args.onAccount).toHaveBeenCalledTimes(0);
    await expect(args.onFile).toHaveBeenCalledTimes(0);
  },
};
