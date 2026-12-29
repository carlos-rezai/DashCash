import type { ComponentProps } from 'react';
import type { Account } from '@dashcash/contract';
import type { Meta, StoryObj } from '@storybook/react-vite';
import styled from 'styled-components';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';
import { Snackbar } from '../../../components/Snackbar/Snackbar.tsx';
import { Stepper } from '../../../components/Stepper/Stepper.tsx';
import { SnackbarsProvider } from '../../../hooks/useSnackbars/useSnackbars.tsx';
import { TodayProvider } from '../../../hooks/useToday/useToday.ts';
import { Button } from '../../../primitives/Button/Button.tsx';
import { expectRestingColour } from '../../../test-support/expectRestingColour/expectRestingColour.ts';
import {
  installFakeAccounts,
  SAMPLE_ACCOUNTS,
} from '../../../test-support/fakeAccounts/fakeAccounts.ts';
import type { FakeBridge } from '../../../test-support/fakeBridge/fakeBridge.ts';
import {
  answerImport,
  createSampleFile,
  KNOWN_BANK_PREVIEW,
} from '../../../test-support/fakeImport/fakeImport.ts';
import { findReference } from '../../../test-support/findReference/findReference.ts';
import { Notifications } from '../../../test-support/Notifications/Notifications.tsx';
import { readComputedColour } from '../../../test-support/readComputedColour/readComputedColour.ts';
import { readTextBox } from '../../../test-support/readTextBox/readTextBox.ts';
import { readTexts } from '../../../test-support/readTexts/readTexts.ts';
import { setViewport } from '../../../test-support/setViewport/setViewport.ts';
import { waitForSnackbars } from '../../../test-support/waitForSnackbars/waitForSnackbars.ts';
import { waitTwoFrames } from '../../../test-support/waitTwoFrames/waitTwoFrames.ts';
import { AccountsProvider } from '../../accounts/index.ts';
import { FileStep } from '../FileStep/FileStep.tsx';
import { ImportWizard } from './ImportWizard.tsx';

// ImportWizard.dc.html, the outer div: --space-6 between the Stepper, the step
// and the footer.
const PART_GAP = 20.4;
// Its footer: --space-4 below the hairline in --color-divider, --space-3
// between the line and the button; the line at 13 px in --sb-text-faint.
const FOOTER_PADDING = 13.6;
const FOOTER_GAP = 10.2;
const HAIRLINE = 1;
const LINE_FONT_SIZE = '13px';
const DIVIDER = 'color-mix(in srgb, #e9f1fa 16%, transparent)';
const TEXT_FAINT = 'color-mix(in srgb, #e9f1fa 60%, transparent)';

const WIDE = { width: 1160, height: 1000 };

const TODAY = new Date(2026, 9, 26);

const STEPS = ['File', 'Preview'];
const STEP_LINE = 'Step 1 of 2';
const NEXT = 'Preview';
const READ_ERROR = "Couldn't load your accounts";
const FIRST_ACCOUNT = 'postbank';
const OTHER_ACCOUNT = 'sparkasse';
const OTHER_ACCOUNT_NAME = 'Sparkasse Giro';

const { name: FILE_NAME, size: FILE_SIZE } = createSampleFile();
const FILE_DETAILS = '8,4 KB · header row read';
const NEW_FORMAT = 'New bank format';
const KNOWN_BANK = 'Sparkasse CSV-CAMT V2 detected';
const PDF_NAME = 'Invented_Giro.pdf';
// The hook's error for a file that is no CSV: its title and its message.
const PDF_ERROR = [
  `Couldn't read ${PDF_NAME}`,
  "This isn't a CSV export. Download the CSV from your bank's online banking and try again.",
];

// The wizard takes no prop. Typecheck fails when one is added.
type Exactly<Actual, Expected> = [Actual] extends [Expected]
  ? [Expected] extends [Actual]
    ? true
    : false
  : false;
const NO_PROPS: Exactly<keyof ComponentProps<typeof ImportWizard>, never> =
  true;

// The Fake bridge of the running story.
let bridge: FakeBridge | undefined;

// The wizard's place in the canvas. While it rests, it is out of the pointer's
// reach: Chromium on Linux can apply :hover without pointer movement.
const Holder = styled.div`
  &[data-resting] {
    pointer-events: none;
  }
`;

function noop(): void {
  // A reference is never used.
}

function theHolder(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByTestId('holder');
}

// The one element of the wizard that is equal to the reference.
function theCopy(canvasElement: HTMLElement, testId: string): Element {
  const reference = findReference(canvasElement, testId);
  const copies = [
    ...theHolder(canvasElement).querySelectorAll<HTMLElement>('*'),
  ].filter((element) => element.isEqualNode(reference));
  const [copy] = copies;
  if (copy === undefined || copies.length > 1) {
    throw new Error(`${String(copies.length)} of ${testId} instead of one`);
  }
  return copy;
}

// The step line, once the provider has read the accounts.
async function findStepLine(canvasElement: HTMLElement): Promise<HTMLElement> {
  return within(theHolder(canvasElement)).findByText(STEP_LINE);
}

function nextButton(canvasElement: HTMLElement): HTMLElement {
  return within(theHolder(canvasElement)).getByRole('button', { name: NEXT });
}

// The footer: the element that holds the step line.
function footerOf(line: HTMLElement): HTMLElement {
  const footer = line.parentElement;
  if (footer === null) {
    throw new Error('no footer');
  }
  return footer;
}

// The names of the accounts shown as chosen.
function chosenNames(canvasElement: HTMLElement): (string | undefined)[] {
  return within(theHolder(canvasElement))
    .queryAllByRole('button', { pressed: true })
    .map((tile) => readTexts(tile)[0]);
}

// The primary button "Preview" with arrowRight after its label, disabled.
async function expectNextDisabled(canvasElement: HTMLElement): Promise<void> {
  const next = nextButton(canvasElement);
  await expect(next, 'no file yet').toBeDisabled();
  await expect(
    next.isEqualNode(findReference(canvasElement, 'next-reference')),
    'the primary button with its arrow',
  ).toBe(true);
}

// The same button, enabled.
async function expectNextEnabled(canvasElement: HTMLElement): Promise<void> {
  const next = nextButton(canvasElement);
  await expect(next, 'a file read').toBeEnabled();
  await expect(
    next.isEqualNode(findReference(canvasElement, 'enabled-next-reference')),
    'the primary button with its arrow',
  ).toBe(true);
}

// The wizard once the accounts are read, within the pointer's reach.
async function openWizard(canvasElement: HTMLElement): Promise<void> {
  await findStepLine(canvasElement);
  theHolder(canvasElement).removeAttribute('data-resting');
}

// The one file input, which no role finds because it is hidden.
function theInput(canvasElement: HTMLElement): HTMLInputElement {
  const inputs =
    theHolder(canvasElement).querySelectorAll<HTMLInputElement>(
      'input[type="file"]',
    );
  const [input] = inputs;
  if (input === undefined || inputs.length > 1) {
    throw new Error(`${String(inputs.length)} file inputs instead of one`);
  }
  return input;
}

async function chooseSampleFile(canvasElement: HTMLElement): Promise<void> {
  await userEvent.upload(theInput(canvasElement), createSampleFile());
}

// The previews asked for so far: this one alone, of the sample file for this
// account.
async function waitForOnePreview(accountId: string): Promise<void> {
  await waitFor(async () => {
    const previews = (bridge?.requests ?? []).filter(
      ({ channel }) => channel === 'import:preview',
    );
    await expect(
      previews.map(({ request }) => request),
      'the previews asked for',
    ).toMatchObject([{ accountId, file: { name: FILE_NAME } }]);
  });
}

// The slot in the zone's place, with the sample file's name, its size and this
// Tag, and the button enabled.
async function expectFileShown(
  canvasElement: HTMLElement,
  tag: string,
  testId: string,
): Promise<void> {
  const wizard = within(theHolder(canvasElement));
  await expect(await wizard.findByText(FILE_NAME)).toBeVisible();
  await expect(wizard.getByText(FILE_DETAILS)).toBeVisible();
  await expect(wizard.getByText(tag)).toBeVisible();
  await expect(
    theCopy(canvasElement, testId),
    'the file step with the file',
  ).toBeVisible();
  await expectNextEnabled(canvasElement);
}

// The file step with the first account and the empty zone, and the button
// disabled.
async function expectNoFile(canvasElement: HTMLElement): Promise<void> {
  await expect(
    theCopy(canvasElement, 'sample-step-reference'),
    'the file step without a file',
  ).toBeVisible();
  await expectNextDisabled(canvasElement);
}

function middleY(box: DOMRect): number {
  return box.top + box.height / 2;
}

function install(accounts: Account[]): FakeBridge {
  return installFakeAccounts(accounts, { handlers: answerImport() });
}

const meta = {
  title: 'Features/ImportWizard',
  component: ImportWizard,
  parameters: { layout: 'fullscreen' },
  render: () => (
    <TodayProvider today={TODAY}>
      <SnackbarsProvider>
        <AccountsProvider>
          <Holder data-testid="holder" data-resting>
            <ImportWizard />
          </Holder>
          <Notifications />
          {/* What the wizard is made of, for the comparison; never shown. */}
          <div hidden data-testid="stepper-reference">
            <Stepper steps={STEPS} current={0} onStep={noop} />
          </div>
          <div hidden data-testid="sample-step-reference">
            <FileStep
              accounts={SAMPLE_ACCOUNTS}
              accountId={FIRST_ACCOUNT}
              file={null}
              profileName={null}
              onAccount={noop}
              onFile={noop}
              onRemove={noop}
            />
          </div>
          <div hidden data-testid="empty-step-reference">
            <FileStep
              accounts={[]}
              accountId=""
              file={null}
              profileName={null}
              onAccount={noop}
              onFile={noop}
              onRemove={noop}
            />
          </div>
          <div hidden data-testid="new-format-reference">
            <FileStep
              accounts={SAMPLE_ACCOUNTS}
              accountId={FIRST_ACCOUNT}
              file={{ name: FILE_NAME, size: FILE_SIZE }}
              profileName={null}
              onAccount={noop}
              onFile={noop}
              onRemove={noop}
            />
          </div>
          <div hidden data-testid="known-bank-reference">
            <FileStep
              accounts={SAMPLE_ACCOUNTS}
              accountId={FIRST_ACCOUNT}
              file={{ name: FILE_NAME, size: FILE_SIZE }}
              profileName={KNOWN_BANK_PREVIEW.profileName}
              onAccount={noop}
              onFile={noop}
              onRemove={noop}
            />
          </div>
          <div hidden data-testid="next-reference">
            <Button
              variant="primary"
              iconRight="arrowRight"
              label={NEXT}
              disabled
            />
          </div>
          <div hidden data-testid="enabled-next-reference">
            <Button variant="primary" iconRight="arrowRight" label={NEXT} />
          </div>
          <div hidden data-testid="error-reference">
            <Snackbar tone="error" title={READ_ERROR} />
          </div>
        </AccountsProvider>
      </SnackbarsProvider>
    </TodayProvider>
  ),
  beforeEach: async () => {
    bridge = install(SAMPLE_ACCOUNTS);
    await setViewport(WIDE.width, WIDE.height);
  },
} satisfies Meta<typeof ImportWizard>;

export default meta;

type Story = StoryObj<typeof meta>;

// The two steps with "File" current, the first stored account chosen, no file,
// and so a disabled button.
export const SampleAccounts: Story = {
  play: async ({ canvasElement }) => {
    await expect(NO_PROPS).toBe(true);

    await expect(await findStepLine(canvasElement)).toBeVisible();
    const stepper = theCopy(canvasElement, 'stepper-reference');
    await expect(readTexts(stepper), 'the steps').toEqual([
      '1',
      'File',
      '2',
      'Preview',
    ]);
    const current = stepper.querySelectorAll('[aria-current="step"]');
    await expect(
      [...current].map((step) => readTexts(step)),
      'the current step',
    ).toEqual([['1', 'File']]);

    await expect(
      theCopy(canvasElement, 'sample-step-reference'),
      'the file step',
    ).toBeVisible();
    await expect(chosenNames(canvasElement), 'the first account').toEqual([
      'Postbank Giro',
    ]);
    await expectNextDisabled(canvasElement);
  },
};

// Without any account: the Target account card with its titles alone, and the
// button disabled.
export const NoAccount: Story = {
  beforeEach: () => {
    bridge = install([]);
  },
  play: async ({ canvasElement }) => {
    await expect(await findStepLine(canvasElement)).toBeVisible();
    await expect(
      theCopy(canvasElement, 'stepper-reference'),
      'the steps',
    ).toBeVisible();
    await expect(
      theCopy(canvasElement, 'empty-step-reference'),
      'the file step without accounts',
    ).toBeVisible();
    await expect(chosenNames(canvasElement), 'no account').toEqual([]);
    await expectNextDisabled(canvasElement);
  },
};

// Nothing at all while the accounts are read; the wizard once they are.
export const Loading: Story = {
  beforeEach: () => {
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS, {
      handlers: answerImport(),
      pending: ['accounts:list'],
    });
  },
  play: async ({ canvasElement }) => {
    await waitFor(async () => {
      await expect(
        (bridge?.requests ?? []).map((request) => request.channel),
        'the accounts asked for',
      ).toContain('accounts:list');
    });
    await waitTwoFrames();
    const holder = theHolder(canvasElement);
    await expect(holder.childElementCount, 'no element').toBe(0);
    await expect(holder.textContent, 'no text').toBe('');

    bridge?.release('accounts:list');
    await expect(await findStepLine(canvasElement)).toBeVisible();
  },
};

// The accounts cannot be read: the error Snackbar with its title alone, in the
// wizard's place, and nothing else.
export const FailedRead: Story = {
  beforeEach: () => {
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS, {
      handlers: answerImport(),
      failing: ['accounts:list'],
    });
  },
  play: async ({ canvasElement }) => {
    const holder = theHolder(canvasElement);
    const alert = await within(holder).findByRole('alert');
    await expect(within(alert).getByText(READ_ERROR)).toBeVisible();
    await expect(
      alert.isEqualNode(findReference(canvasElement, 'error-reference')),
      'the error Snackbar with the title alone',
    ).toBe(true);
    await expect(holder.childElementCount, 'one element').toBe(1);
    await expect(holder.firstElementChild === alert, 'the Snackbar').toBe(true);
  },
};

// The Stepper, the step and the footer one below the other; in the footer the
// line at the left and the button at the right, below a hairline.
export const Layout: Story = {
  play: async ({ canvasElement }) => {
    const line = await findStepLine(canvasElement);
    const footer = footerOf(line);
    const wizard = theHolder(canvasElement).getBoundingClientRect();
    const stepper = theCopy(
      canvasElement,
      'stepper-reference',
    ).getBoundingClientRect();
    const step = theCopy(
      canvasElement,
      'sample-step-reference',
    ).getBoundingClientRect();
    const foot = footer.getBoundingClientRect();
    const lineBox = line.getBoundingClientRect();
    const next = nextButton(canvasElement).getBoundingClientRect();

    await expect(stepper.top, 'the steps on top').toBeCloseTo(wizard.top, 1);
    await expect(step.top - stepper.bottom, 'steps to step').toBeCloseTo(
      PART_GAP,
      1,
    );
    await expect(foot.top - step.bottom, 'step to footer').toBeCloseTo(
      PART_GAP,
      1,
    );

    await expect(getComputedStyle(footer).borderTopWidth, 'hairline').toBe(
      `${String(HAIRLINE)}px`,
    );
    await expect(foot.left, 'hairline from the left').toBeCloseTo(
      wizard.left,
      1,
    );
    await expect(foot.right, 'hairline to the right').toBeCloseTo(
      wizard.right,
      1,
    );
    await expect(
      next.top - foot.top - HAIRLINE,
      'below the hairline',
    ).toBeCloseTo(FOOTER_PADDING, 1);

    await expect(readTextBox(line).left, 'line at the left').toBeCloseTo(
      wizard.left,
      1,
    );
    await expect(next.right, 'button at the right').toBeCloseTo(
      wizard.right,
      1,
    );
    await expect(next.left - lineBox.right, 'line to button').toBeCloseTo(
      FOOTER_GAP,
      1,
    );
    // The text, since a stretched box keeps its middle; within half a pixel.
    await expect(
      middleY(readTextBox(line)),
      'line level with the button',
    ).toBeCloseTo(middleY(next), 0);
  },
};

// The hairline in the divider colour, the step line small and faint.
export const FooterColours: Story = {
  play: async ({ canvasElement }) => {
    const line = await findStepLine(canvasElement);
    const footer = footerOf(line);
    await expect(footer.matches(':hover'), 'footer hovered').toBe(false);
    const style = getComputedStyle(footer);
    await expect(style.borderTopStyle, 'an unbroken hairline').toBe('solid');
    await expect(style.borderTopColor, 'hairline colour').toBe(
      readComputedColour(DIVIDER),
    );
    await expectRestingColour(theHolder(canvasElement), STEP_LINE, TEXT_FAINT);
    await expect(getComputedStyle(line).fontSize, 'line size').toBe(
      LINE_FONT_SIZE,
    );
  },
};

// A file chosen: asked about for the first account, it takes the zone's place
// as a New bank format, and the button is enabled.
export const FileChosen: Story = {
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await chooseSampleFile(canvasElement);
    await waitForOnePreview(FIRST_ACCOUNT);
    await expectFileShown(canvasElement, NEW_FORMAT, 'new-format-reference');
  },
};

// The file of a bank with a stored profile: the slot names it.
export const KnownBank: Story = {
  beforeEach: () => {
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS, {
      handlers: answerImport(KNOWN_BANK_PREVIEW),
    });
  },
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await chooseSampleFile(canvasElement);
    await waitForOnePreview(FIRST_ACCOUNT);
    await expectFileShown(canvasElement, KNOWN_BANK, 'known-bank-reference');
  },
};

// Another account chosen shows as the only chosen one, and the file is asked
// about for it.
export const OtherAccount: Story = {
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await userEvent.click(
      within(theHolder(canvasElement)).getByText(OTHER_ACCOUNT_NAME),
    );
    await expect(chosenNames(canvasElement), 'the account clicked').toEqual([
      OTHER_ACCOUNT_NAME,
    ]);
    await chooseSampleFile(canvasElement);
    await waitForOnePreview(OTHER_ACCOUNT);
  },
};

// Without any account the file is asked about for none.
export const NoAccountFileChosen: Story = {
  beforeEach: () => {
    bridge = install([]);
  },
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await chooseSampleFile(canvasElement);
    await waitForOnePreview('');
  },
};

// While the first answer is on its way there is no file yet; it comes with the
// answer.
export const AnswerPending: Story = {
  beforeEach: () => {
    bridge = installFakeAccounts(SAMPLE_ACCOUNTS, {
      handlers: answerImport(),
      pending: ['import:preview'],
    });
  },
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await chooseSampleFile(canvasElement);
    await waitForOnePreview(FIRST_ACCOUNT);
    await waitTwoFrames();
    await expectNoFile(canvasElement);

    bridge?.release('import:preview');
    await expectFileShown(canvasElement, NEW_FORMAT, 'new-format-reference');
  },
};

// Remove brings the zone back and disables the button.
export const FileRemoved: Story = {
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    await chooseSampleFile(canvasElement);
    await waitForOnePreview(FIRST_ACCOUNT);
    await expectFileShown(canvasElement, NEW_FORMAT, 'new-format-reference');

    await userEvent.click(
      within(theHolder(canvasElement)).getByRole('button', { name: 'Remove' }),
    );
    await expectNoFile(canvasElement);
  },
};

// A dropped PDF is refused: the hook's error is the only snackbar, the zone
// stays and so does the disabled button.
export const PdfDropped: Story = {
  play: async ({ canvasElement }) => {
    await openWizard(canvasElement);
    const load = new DataTransfer();
    load.items.add(new File(['invented'], PDF_NAME));
    const zone = within(theHolder(canvasElement)).getByRole('button', {
      name: /^Drop a bank CSV here/,
    });
    await fireEvent(
      zone,
      new DragEvent('drop', {
        bubbles: true,
        cancelable: true,
        composed: true,
        dataTransfer: load,
      }),
    );
    await waitForSnackbars(canvasElement, PDF_ERROR);
    await expectNoFile(canvasElement);
  },
};
