import { useState, type ComponentProps, type ReactNode } from 'react';
import type { Rule, RuleUpdate } from '@dashcash/contract';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import styled from 'styled-components';
import { FormField } from '../../../components/FormField/FormField.tsx';
import { SnackbarHost } from '../../../components/SnackbarHost/SnackbarHost.tsx';
import { SnackbarsProvider } from '../../../hooks/useSnackbars/useSnackbars.tsx';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Input } from '../../../primitives/Input/Input.tsx';
import { Segmented } from '../../../primitives/Segmented/Segmented.tsx';
import { Select } from '../../../primitives/Select/Select.tsx';
import { chooseOption } from '../../../test-support/chooseOption/chooseOption.ts';
import { cloneWithoutLinks } from '../../../test-support/cloneWithoutLinks/cloneWithoutLinks.ts';
import type { FakeBridge } from '../../../test-support/fakeBridge/fakeBridge.ts';
import {
  installFakeCategories,
  SAMPLE_CATEGORIES,
  SAMPLE_RULES,
} from '../../../test-support/fakeCategories/fakeCategories.ts';
import { findNotifications } from '../../../test-support/findNotifications/findNotifications.ts';
import { findReference } from '../../../test-support/findReference/findReference.ts';
import { Notifications } from '../../../test-support/Notifications/Notifications.tsx';
import {
  EARLIER_TITLE,
  OTHER_KEYED_TITLE,
  OTHER_TITLE,
  OtherSnackbars,
  SHOW_OTHERS,
} from '../../../test-support/OtherSnackbars/OtherSnackbars.tsx';
import { readComputedColour } from '../../../test-support/readComputedColour/readComputedColour.ts';
import { readTexts } from '../../../test-support/readTexts/readTexts.ts';
import { setViewport } from '../../../test-support/setViewport/setViewport.ts';
import { takeElementAt } from '../../../test-support/takeElementAt/takeElementAt.ts';
import { waitForSnackbars } from '../../../test-support/waitForSnackbars/waitForSnackbars.ts';
import { CategoriesProvider } from '../useCategories/useCategories.tsx';
import { useRules } from '../useRules/useRules.tsx';
import { RuleFormModal } from './RuleFormModal.tsx';

// RuleList.dc.html's preview frame.
const PREVIEW = { width: 720, height: 800 };

// The Modal of RuleList.dc.html, at the Modal's default width: 460 px with a
// 1 px outline and --space-6 inside it (20.4 px at 0.85x density), --space-4
// between its rows, --space-3 between its two columns, and --space-2 between
// its two actions.
const WIDTH = 460;
const INSET = 1 + 20.4;
const ROW_GAP = 13.6;
const COLUMN_GAP = 10.2;
const ACTIONS_GAP = 6.8;
// Segmented.dc.html at its md size, inside a 1 px border.
const SEGMENTED_HEIGHT = 36;
const SEGMENTED_BORDER = 1;

// A point of the backdrop, in the frame's corner outside the panel.
const CORNER = 4;

// The copy of RuleList.dc.html, verbatim.
const TITLE = 'Edit rule';
const SUBTITLE =
  'Applies to future imports; past transactions keep their category.';
const MATCH_TYPE = 'Match type';
const EXACT = 'Exact';
const CONTAINS = 'Contains';
const EXACT_HINT = 'A merchant you approved once.';
const CONTAINS_HINT = 'A keyword anywhere in the field, e.g. AMAZON.';
const PATTERN = 'Pattern';
const FIELD = 'Field';
const MERCHANT = 'Merchant';
const PAYPAL_PURPOSE = 'Purpose · PayPal';
const KLARNA_PURPOSE = 'Purpose · Klarna';
const CATEGORY = 'Category';
const CANCEL = 'Cancel';
const SAVE_RULE = 'Save rule';
// The accessible name of the Modal's close button.
const CLOSE = 'Close';

const MATCH_OPTIONS = [
  { value: 'exact', label: EXACT },
  { value: 'contains', label: CONTAINS },
];

// The three fields every rule can have, and the fourth, which only a rule
// stored with it can.
const THREE_FIELDS = [MERCHANT, PAYPAL_PURPOSE, KLARNA_PURPOSE];
const MERCHANT_AND_PURPOSE = 'Merchant + purpose';
const FOUR_FIELDS = [...THREE_FIELDS, MERCHANT_AND_PURPOSE];

// The sample categories in list order, written out from store.js and
// --sb-cat-1 to --sb-cat-17: id, name, colour.
const SHOWN_CATEGORIES: [string, string, string][] = [
  ['groceries', 'Groceries', '#f08f87'],
  ['dining', 'Dining out', '#5cc697'],
  ['shopping', 'Shopping', '#ba9cef'],
  ['leisure', 'Leisure', '#d8a44e'],
  ['pets', 'Pets', '#36c1dd'],
  ['transport', 'Transport', '#e88db5'],
  ['hobbies', 'Hobbies', '#95bd6a'],
  ['health', 'Health', '#8dabfa'],
  ['gifts', 'Gifts', '#ed946c'],
  ['cash', 'Cash', '#39c6b4'],
  ['rent', 'Rent', '#d094dd'],
  ['utilities', 'Utilities', '#c3ae4c'],
  ['phone', 'Phone & internet', '#57baef'],
  ['insurance', 'Insurance', '#ef8d99'],
  ['subscriptions', 'Subscriptions', '#72c385'],
  ['salary', 'Salary', '#aaa1f6'],
  ['wohngeld', 'Wohngeld', '#e29d56'],
];
const CATEGORY_NAMES = SHOWN_CATEGORIES.map(([, name]) => name);
const CASH = 'Cash';

const FIELD_OPTIONS = [
  { value: 'merchant', label: MERCHANT },
  { value: 'paypalPurpose', label: PAYPAL_PURPOSE },
  { value: 'klarnaPurpose', label: KLARNA_PURPOSE },
];
const CATEGORY_OPTIONS = SHOWN_CATEGORIES.map(([value, label, color]) => ({
  value,
  label,
  color,
}));

// Two of the sample rules, one of each match.
const EXACT_RULE = { id: 'u1', pattern: 'rewe markt' };
const CONTAINS_RULE = { id: 'u3', pattern: 'AMAZON' };
const UNKNOWN_ID = 'invented-unknown';
// Another exact rule.
const OTHER_EXACT_RULE = { id: 'u4', pattern: 'zooplus' };
// An ordinary rule whose field and category are not the first of their lists.
const KLARNA_RULE = {
  id: 'u8',
  field: KLARNA_PURPOSE,
  category: 'Dining out',
  colour: '#5cc697',
};
// The Built-in rule, stored with the fourth field.
const BUILT_IN_RULE = { id: 'u0' };

// An ordinary rule stored with the fourth field, and the Built-in rule stored
// with another one: the field decides, not the Built-in rule.
const FIELDS_SWAPPED: Rule[] = [
  {
    id: BUILT_IN_RULE.id,
    match: 'contains',
    pattern: 'Invented Cash',
    field: 'merchant',
    categoryId: 'cash',
    builtIn: true,
    hits: 0,
  },
  {
    id: EXACT_RULE.id,
    match: 'exact',
    pattern: 'invented books',
    field: 'merchantAndPurpose',
    categoryId: 'hobbies',
    builtIn: false,
    hits: 0,
  },
];

const TYPED_PATTERN = 'Invented Books';
const BLANK_PATTERN = '   ';
// Only its outer spaces are dropped: the two inside stay.
const SPACED_PATTERN = '  Invented  Books ';
const TRIMMED_PATTERN = 'Invented  Books';

// The snackbar of a rejected save, and the key it is shown under.
const SAVE_ERROR = "Couldn't save the rule";
const SAVE_ERROR_KEY = 'rules-update';

// The exact rule with all four values changed: what the form then shows, and
// the request that stores it.
const EDITED_VALUES = {
  match: CONTAINS,
  pattern: SPACED_PATTERN,
  field: KLARNA_PURPOSE,
  category: CASH,
};
const EDITED_UPDATE: RuleUpdate = {
  id: EXACT_RULE.id,
  match: 'contains',
  pattern: TRIMMED_PATTERN,
  field: 'klarnaPurpose',
  categoryId: 'cash',
};

// What holds the form of the Story, and the form of a known rule beside it.
const HOLDER = 'holder';
const KNOWN_HOLDER = 'known-holder';

// The openers the reopening and the switching Stories render beside the form.
const OPEN_THE_FORM = 'Open the form';
const EDIT_THE_OTHER = 'Edit the other rule instead';

type RuleFormModalProps = ComponentProps<typeof RuleFormModal>;

function noop(): void {
  // The reference controls are never used, and no Story closes these forms.
}

// The Fake bridge of the running Story.
let bridge: FakeBridge | undefined;

function channelsAsked(): string[] {
  return (bridge?.requests ?? []).map((request) => request.channel);
}

function updatesSent(): unknown[] {
  return (bridge?.requests ?? [])
    .filter(({ channel }) => channel === 'rules:update')
    .map(({ request }) => request);
}

// What RuleList.dc.html draws the form from, for the comparison; never shown.
function References() {
  const references: [string, ReactNode][] = [
    [
      'match-exact',
      <FormField label={MATCH_TYPE} hint={EXACT_HINT}>
        <Segmented
          size="md"
          value="exact"
          options={MATCH_OPTIONS}
          onChange={noop}
        />
      </FormField>,
    ],
    [
      'match-contains',
      <FormField label={MATCH_TYPE} hint={CONTAINS_HINT}>
        <Segmented
          size="md"
          value="contains"
          options={MATCH_OPTIONS}
          onChange={noop}
        />
      </FormField>,
    ],
    [
      'pattern-exact',
      <FormField label={PATTERN}>
        <Input value={EXACT_RULE.pattern} onChange={noop} />
      </FormField>,
    ],
    [
      'pattern-contains',
      <FormField label={PATTERN}>
        <Input value={CONTAINS_RULE.pattern} onChange={noop} />
      </FormField>,
    ],
    [
      'field-klarna',
      <FormField label={FIELD}>
        <Select value="klarnaPurpose" options={FIELD_OPTIONS} onChange={noop} />
      </FormField>,
    ],
    [
      'category-dining',
      <FormField label={CATEGORY}>
        <Select
          value="dining"
          options={CATEGORY_OPTIONS}
          showSwatch
          onChange={noop}
        />
      </FormField>,
    ],
    ['cancel', <Button variant="secondary" label={CANCEL} />],
    ['save-rule', <Button variant="primary" icon="check" label={SAVE_RULE} />],
    [
      'save-rule-disabled',
      <Button variant="primary" icon="check" label={SAVE_RULE} disabled />,
    ],
    [
      'save-error',
      <SnackbarHost
        items={[{ id: 'save-error', tone: 'error', title: SAVE_ERROR }]}
        onDismiss={noop}
      />,
    ],
  ];
  return (
    <>
      {references.map(([testId, element]) => (
        <div hidden key={testId} data-testid={testId}>
          {element}
        </div>
      ))}
    </>
  );
}

// Its content once the rules are read, as RuleList, which owns the modal,
// renders nothing before.
function WhenReady({ children }: { children: ReactNode }) {
  const { status } = useRules();
  return status === 'ready' ? children : null;
}

// Holds the form out of the pointer's reach, for the resting colours: Chromium
// on Linux can apply :hover without pointer movement.
const Resting = styled.div`
  pointer-events: none;
`;

function renderInProvider(content: ReactNode) {
  return (
    <SnackbarsProvider>
      <CategoriesProvider>
        <WhenReady>{content}</WhenReady>
        <References />
      </CategoriesProvider>
      <Notifications />
    </SnackbarsProvider>
  );
}

// A form that the opener beside it opens again once Cancel has closed it.
function Reopening() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
        }}
      >
        {OPEN_THE_FORM}
      </button>
      <RuleFormModal
        open={open}
        ruleId={EXACT_RULE.id}
        onClose={() => {
          setOpen(false);
        }}
      />
    </>
  );
}

// An open form of the exact rule, whose ruleId the opener beside it changes.
function Switching({ otherId }: { otherId: string }) {
  const [ruleId, setRuleId] = useState(EXACT_RULE.id);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setRuleId(otherId);
        }}
      >
        {EDIT_THE_OTHER}
      </button>
      <RuleFormModal open ruleId={ruleId} onClose={noop} />
    </>
  );
}

// The open form, named by its title.
async function findDialog(canvasElement: HTMLElement): Promise<HTMLElement> {
  return within(canvasElement).findByRole('dialog', { name: TITLE });
}

// The FormField whose label reads the text: the label's frame.
function fieldOf(dialog: HTMLElement, label: string): HTMLElement {
  const frame = within(dialog).getByText(label, {
    selector: 'label',
  }).parentElement;
  if (frame === null) {
    throw new Error(`no field ${label}`);
  }
  return frame;
}

function patternInputOf(dialog: HTMLElement): HTMLInputElement {
  return within(dialog).getByLabelText<HTMLInputElement>(PATTERN);
}

function buttonOf(dialog: HTMLElement, name: string): HTMLButtonElement {
  return within(dialog).getByRole<HTMLButtonElement>('button', { name });
}

function radioOf(dialog: HTMLElement, name: string): HTMLElement {
  return within(dialog).getByRole('radio', { name });
}

function groupOf(dialog: HTMLElement): HTMLElement {
  return within(fieldOf(dialog, MATCH_TYPE)).getByRole('radiogroup');
}

function radiosOf(container: Element): Element[] {
  return [...container.querySelectorAll('[role="radio"]')];
}

function boxOf(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

// Every text of the form of an ordinary rule, the options of its two Selects
// included, in order, with the hint of the chosen match.
function textsWith(hint: string): string[] {
  return [
    TITLE,
    SUBTITLE,
    MATCH_TYPE,
    EXACT,
    CONTAINS,
    hint,
    PATTERN,
    FIELD,
    ...THREE_FIELDS,
    CATEGORY,
    ...CATEGORY_NAMES,
    CANCEL,
    SAVE_RULE,
  ];
}

// The Match type field as the reference draws it: both options, with the
// chosen one filled, and the hint below them.
async function expectMatch(
  canvasElement: HTMLElement,
  dialog: HTMLElement,
  testId: string,
): Promise<void> {
  const field = fieldOf(dialog, MATCH_TYPE);
  const reference = findReference(canvasElement, testId);
  const drawnRadios = radiosOf(reference);
  const radios = radiosOf(groupOf(dialog));
  await expect(radios.length, 'one option for each match').toBe(
    drawnRadios.length,
  );
  for (const [index, radio] of radios.entries()) {
    await expect(
      radio.isEqualNode(takeElementAt(drawnRadios, index)),
      `${testId}: option ${String(index)} as Segmented.dc.html draws it`,
    ).toBe(true);
  }
  await expect(
    field.lastElementChild?.isEqualNode(reference.lastElementChild),
    `${testId}: the hint as FormField.dc.html draws it`,
  ).toBe(true);
}

async function expectField(
  canvasElement: HTMLElement,
  dialog: HTMLElement,
  label: string,
  testId: string,
): Promise<void> {
  await expect(
    cloneWithoutLinks(fieldOf(dialog, label)).isEqualNode(
      cloneWithoutLinks(findReference(canvasElement, testId)),
    ),
    `${testId} as RuleList.dc.html draws it`,
  ).toBe(true);
}

async function expectPattern(
  canvasElement: HTMLElement,
  dialog: HTMLElement,
  testId: string,
): Promise<void> {
  await expectField(canvasElement, dialog, PATTERN, testId);
}

async function expectButton(
  canvasElement: HTMLElement,
  dialog: HTMLElement,
  name: string,
  testId: string,
): Promise<void> {
  await expect(
    buttonOf(dialog, name).isEqualNode(findReference(canvasElement, testId)),
    `${testId} as RuleList.dc.html draws it`,
  ).toBe(true);
}

// Chooses Contains, which the exact rule does not have.
async function chooseContains(dialog: HTMLElement): Promise<void> {
  await userEvent.click(radioOf(dialog, CONTAINS));
  await expect(radioOf(dialog, CONTAINS), 'the match chosen').toBeChecked();
}

async function typePattern(
  dialog: HTMLElement,
  pattern = TYPED_PATTERN,
): Promise<void> {
  const input = patternInputOf(dialog);
  await userEvent.clear(input);
  await userEvent.type(input, pattern);
  await expect(input, 'the pattern typed').toHaveValue(pattern);
}

// The Select the label names.
async function findSelect(
  dialog: HTMLElement,
  label: string,
): Promise<HTMLSelectElement> {
  const select = within(dialog).queryByRole<HTMLSelectElement>('combobox', {
    name: label,
  });
  await expect(select, `the ${label} select`).not.toBeNull();
  if (select === null) {
    throw new Error(`no select ${label}`);
  }
  return select;
}

function optionsOf(select: HTMLSelectElement): string[] {
  return [...select.options].map((option) => option.label);
}

// Chooses the option and checks that the Select then shows it.
async function choose(
  dialog: HTMLElement,
  label: string,
  option: string,
): Promise<void> {
  const select = await findSelect(dialog, label);
  await expect(optionsOf(select), `${option} offered`).toContain(option);
  await chooseOption(select, option);
  await expect(select, `${option} chosen`).toHaveDisplayValue(option);
}

// The Category field shows the colour as its swatch, read at rest.
async function expectCategoryColour(
  dialog: HTMLElement,
  category: string,
  colour: string,
): Promise<void> {
  const swatch = fieldOf(dialog, CATEGORY).querySelector(
    'span[aria-hidden="true"]',
  );
  await expect(swatch, `${category}: a swatch`).not.toBeNull();
  if (swatch === null) {
    throw new Error(`no swatch for ${category}`);
  }
  await expect(swatch.matches(':hover'), 'hovered').toBe(false);
  await expect(
    getComputedStyle(swatch).backgroundColor,
    `the colour of ${category}`,
  ).toBe(readComputedColour(colour));
}

async function clickOpener(
  canvasElement: HTMLElement,
  name: string,
): Promise<void> {
  await userEvent.click(within(canvasElement).getByRole('button', { name }));
}

// One call of onClose, and no request but the reads.
async function expectClosedOnce(
  onClose: RuleFormModalProps['onClose'],
): Promise<void> {
  await expect(onClose, 'onClose').toHaveBeenCalledTimes(1);
  await expect(channelsAsked(), 'no request but the reads').toEqual([
    'categories:list',
    'rules:list',
  ]);
}

// The four values the open form shows.
async function expectValues(
  dialog: HTMLElement,
  values: typeof EDITED_VALUES,
  when: string,
): Promise<void> {
  await expect(radioOf(dialog, values.match), `${when}: match`).toBeChecked();
  await expect(patternInputOf(dialog), `${when}: pattern`).toHaveValue(
    values.pattern,
  );
  await expect(
    await findSelect(dialog, FIELD),
    `${when}: field`,
  ).toHaveDisplayValue(values.field);
  await expect(
    await findSelect(dialog, CATEGORY),
    `${when}: category`,
  ).toHaveDisplayValue(values.category);
}

// Changes all four values of the exact rule, from the top of the form to its
// end.
async function editAll(dialog: HTMLElement): Promise<void> {
  await chooseContains(dialog);
  await typePattern(dialog, SPACED_PATTERN);
  await choose(dialog, FIELD, KLARNA_PURPOSE);
  await choose(dialog, CATEGORY, CASH);
}

async function pressSave(dialog: HTMLElement): Promise<void> {
  await userEvent.click(buttonOf(dialog, SAVE_RULE));
}

// Waits until the request, the only one on its Channel, is sent. Strict, so a
// further property fails too, also an undefined one.
async function waitForUpdate(update: RuleUpdate): Promise<void> {
  await waitFor(async () => {
    await expect(updatesSent(), 'one rules:update').toStrictEqual([update]);
  });
}

// One update, one call of onClose after it, no other write and no snackbar.
async function expectSavedOnce(
  canvasElement: HTMLElement,
  onClose: RuleFormModalProps['onClose'],
  update: RuleUpdate,
): Promise<void> {
  await waitForUpdate(update);
  await waitFor(async () => {
    await expect(onClose, 'onClose').toHaveBeenCalledTimes(1);
  });
  await expect(channelsAsked(), 'one update between the reads').toEqual([
    'categories:list',
    'rules:list',
    'rules:update',
    'rules:list',
    'categories:list',
  ]);
  await expect(
    readTexts(findNotifications(canvasElement)),
    'no snackbar',
  ).toEqual([]);
  await expect(onClose, 'still only once').toHaveBeenCalledTimes(1);
}

// The Story's id renders nothing, while a known rule's form beside it, read
// from the same rules, is there.
async function expectNothing(canvasElement: HTMLElement): Promise<void> {
  const known = await within(canvasElement).findByTestId(KNOWN_HOLDER);
  await expect(
    within(known).queryByRole('dialog', { name: TITLE }),
    'the form of a known rule',
  ).not.toBeNull();
  await expect(
    within(canvasElement).getByTestId(HOLDER).childNodes.length,
    'nothing',
  ).toBe(0);
}

const meta = {
  title: 'Features/RuleFormModal',
  component: RuleFormModal,
  parameters: { layout: 'fullscreen' },
  render: (args) => renderInProvider(<RuleFormModal {...args} />),
  args: { open: true, ruleId: EXACT_RULE.id, onClose: fn() },
  beforeEach: async () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, { rules: SAMPLE_RULES });
    await setViewport(PREVIEW.width, PREVIEW.height);
  },
} satisfies Meta<typeof RuleFormModal>;

export default meta;

type Story = StoryObj<typeof meta>;

// An exact rule: the Modal titled "Edit rule" with its subtitle; Match type
// with Exact chosen and its hint; Pattern filled in; Cancel, and Save rule.
export const ExactRule: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await expect(readTexts(dialog), 'every text, in order').toEqual(
      textsWith(EXACT_HINT),
    );
    await expectMatch(canvasElement, dialog, 'match-exact');
    await expect(patternInputOf(dialog)).toHaveValue(EXACT_RULE.pattern);
    await expectPattern(canvasElement, dialog, 'pattern-exact');
    await expectButton(canvasElement, dialog, CANCEL, 'cancel');
    await expectButton(canvasElement, dialog, SAVE_RULE, 'save-rule');
  },
};

// A contains rule: Contains chosen with its own hint, and its pattern as
// stored.
export const ContainsRule: Story = {
  args: { ruleId: CONTAINS_RULE.id },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await expect(readTexts(dialog), 'every text, in order').toEqual(
      textsWith(CONTAINS_HINT),
    );
    await expectMatch(canvasElement, dialog, 'match-contains');
    await expect(patternInputOf(dialog)).toHaveValue(CONTAINS_RULE.pattern);
    await expectPattern(canvasElement, dialog, 'pattern-contains');
  },
};

// The panel at the Modal's default width, its rows --space-4 apart: the match
// and the pattern over the full width, the row of the two Selects, then the
// actions, --space-2 apart at the right. The match control is 36 px high and as wide as its options, not as its
// field.
export const Layout: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    const panel = boxOf(dialog);
    await expect(panel.width, 'width').toBeCloseTo(WIDTH, 1);

    const match = boxOf(fieldOf(dialog, MATCH_TYPE));
    const pattern = boxOf(fieldOf(dialog, PATTERN));
    for (const [label, field] of [
      [MATCH_TYPE, match],
      [PATTERN, pattern],
    ] as const) {
      await expect(field.left - panel.left, `${label}: left`).toBeCloseTo(
        INSET,
        1,
      );
      await expect(panel.right - field.right, `${label}: right`).toBeCloseTo(
        INSET,
        1,
      );
    }
    await expect(pattern.top - match.bottom, 'match to pattern').toBeCloseTo(
      ROW_GAP,
      1,
    );

    const group = boxOf(groupOf(dialog));
    const lastOption = boxOf(takeElementAt(radiosOf(groupOf(dialog)), 1));
    await expect(group.height, 'the md size').toBeCloseTo(SEGMENTED_HEIGHT, 1);
    await expect(group.left, 'the options at the left').toBeCloseTo(
      match.left,
      1,
    );
    await expect(
      group.right - lastOption.right,
      'only the border after the last option',
    ).toBeCloseTo(SEGMENTED_BORDER, 1);

    await findSelect(dialog, FIELD);
    const field = boxOf(fieldOf(dialog, FIELD));
    await expect(field.top - pattern.bottom, 'pattern to field').toBeCloseTo(
      ROW_GAP,
      1,
    );

    const cancel = boxOf(buttonOf(dialog, CANCEL));
    const save = boxOf(buttonOf(dialog, SAVE_RULE));
    await expect(save.top - field.bottom, 'field to actions').toBeCloseTo(
      ROW_GAP,
      1,
    );
    await expect(cancel.top, 'cancel beside save').toBeCloseTo(save.top, 1);
    await expect(save.left - cancel.right, 'actions gap').toBeCloseTo(
      ACTIONS_GAP,
      1,
    );
    await expect(panel.right - save.right, 'save at the right').toBeCloseTo(
      INSET,
      1,
    );
    await expect(panel.bottom - save.bottom, 'actions last').toBeCloseTo(
      INSET,
      1,
    );
  },
};

// The choice and its hint follow each click, and the pattern stays.
export const ChoosingEachMatch: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    for (const [label, hint, testId] of [
      [CONTAINS, CONTAINS_HINT, 'match-contains'],
      [EXACT, EXACT_HINT, 'match-exact'],
    ] as const) {
      await userEvent.click(within(dialog).getByRole('radio', { name: label }));
      await expect(readTexts(dialog), `the hint of ${label}`).toEqual(
        textsWith(hint),
      );
      await expectMatch(canvasElement, dialog, testId);
      await expect(patternInputOf(dialog)).toHaveValue(EXACT_RULE.pattern);
    }
  },
};

// The pattern can be typed over, and the choice stays.
export const TypingAPattern: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    const input = patternInputOf(dialog);
    await userEvent.clear(input);
    await userEvent.type(input, TYPED_PATTERN);
    await expect(input).toHaveValue(TYPED_PATTERN);
    await expectMatch(canvasElement, dialog, 'match-exact');
  },
};

// Field and Category side by side: two columns of equal width over the full
// width, --space-3 apart.
export const TwoColumns: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await findSelect(dialog, FIELD);
    await findSelect(dialog, CATEGORY);
    const panel = boxOf(dialog);
    const field = boxOf(fieldOf(dialog, FIELD));
    const category = boxOf(fieldOf(dialog, CATEGORY));
    await expect(category.top, 'side by side').toBeCloseTo(field.top, 1);
    await expect(category.left - field.right, 'column gap').toBeCloseTo(
      COLUMN_GAP,
      1,
    );
    await expect(category.width, 'equal columns').toBeCloseTo(field.width, 1);
    await expect(field.left - panel.left, 'field at the left').toBeCloseTo(
      INSET,
      1,
    );
    await expect(
      panel.right - category.right,
      'category at the right',
    ).toBeCloseTo(INSET, 1);
  },
};

// An ordinary rule: Field filled in with the stored one.
export const StoredField: Story = {
  args: { ruleId: KLARNA_RULE.id },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await expect(
      await findSelect(dialog, FIELD),
      'the stored field',
    ).toHaveDisplayValue(KLARNA_RULE.field);
    await expectField(canvasElement, dialog, FIELD, 'field-klarna');
  },
};

// An ordinary rule: Category filled in with the stored one.
export const StoredCategory: Story = {
  args: { ruleId: KLARNA_RULE.id },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await expect(
      await findSelect(dialog, CATEGORY),
      'the stored category',
    ).toHaveDisplayValue(KLARNA_RULE.category);
    await expectField(canvasElement, dialog, CATEGORY, 'category-dining');
  },
};

// An ordinary rule is offered exactly three fields, and each can be chosen.
export const ChoosingEachField: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    const select = await findSelect(dialog, FIELD);
    await expect(optionsOf(select), 'three fields').toEqual(THREE_FIELDS);
    for (const field of [PAYPAL_PURPOSE, KLARNA_PURPOSE, MERCHANT]) {
      await choose(dialog, FIELD, field);
      await expect(optionsOf(select), `three fields at ${field}`).toEqual(
        THREE_FIELDS,
      );
    }
  },
};

// The Built-in rule is offered "Merchant + purpose" as a fourth, last field,
// which is its stored one.
export const BuiltInRule: Story = {
  args: { ruleId: BUILT_IN_RULE.id },
  play: async ({ canvasElement }) => {
    const select = await findSelect(await findDialog(canvasElement), FIELD);
    await expect(optionsOf(select), 'four fields').toEqual(FOUR_FIELDS);
    await expect(select, 'the stored field').toHaveDisplayValue(
      MERCHANT_AND_PURPOSE,
    );
  },
};

// The fourth field stays offered while another one is chosen, and can be
// chosen again.
export const FourthFieldStaysOffered: Story = {
  args: { ruleId: BUILT_IN_RULE.id },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await choose(dialog, FIELD, MERCHANT);
    await expect(
      optionsOf(await findSelect(dialog, FIELD)),
      'still four fields',
    ).toEqual(FOUR_FIELDS);
    await choose(dialog, FIELD, MERCHANT_AND_PURPOSE);
  },
};

// An ordinary rule stored with the fourth field is offered it too.
export const OrdinaryRuleWithTheFourthField: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: FIELDS_SWAPPED,
    });
  },
  play: async ({ canvasElement }) => {
    const select = await findSelect(await findDialog(canvasElement), FIELD);
    await expect(optionsOf(select), 'four fields').toEqual(FOUR_FIELDS);
  },
};

// The Built-in rule stored with another field is not offered the fourth.
export const BuiltInRuleWithAnotherField: Story = {
  args: { ruleId: BUILT_IN_RULE.id },
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: FIELDS_SWAPPED,
    });
  },
  play: async ({ canvasElement }) => {
    const select = await findSelect(await findDialog(canvasElement), FIELD);
    await expect(optionsOf(select), 'three fields').toEqual(THREE_FIELDS);
  },
};

// Every category is offered in the order of the list, here the samples
// reversed, which is neither the order of their names nor of their colours.
export const CategoriesInListOrder: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES.toReversed(), {
      rules: SAMPLE_RULES,
    });
  },
  play: async ({ canvasElement }) => {
    const select = await findSelect(await findDialog(canvasElement), CATEGORY);
    await expect(optionsOf(select), 'every category, in order').toEqual(
      CATEGORY_NAMES.toReversed(),
    );
  },
};

// The stored category's colour is shown as a swatch.
export const StoredCategoryColour: Story = {
  args: { ruleId: KLARNA_RULE.id },
  render: (args) =>
    renderInProvider(
      <Resting>
        <RuleFormModal {...args} />
      </Resting>,
    ),
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await findSelect(dialog, CATEGORY);
    await expectCategoryColour(
      dialog,
      KLARNA_RULE.category,
      KLARNA_RULE.colour,
    );
  },
};

// The colour follows the choice, for every category. The list is reversed, so
// that no category's place in it gives its colour away.
export const ColourFollowsTheChoice: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES.toReversed(), {
      rules: SAMPLE_RULES,
    });
  },
  render: (args) =>
    renderInProvider(
      <Resting>
        <RuleFormModal {...args} />
      </Resting>,
    ),
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    for (const [, name, colour] of SHOWN_CATEGORIES) {
      await choose(dialog, CATEGORY, name);
      await expectCategoryColour(dialog, name, colour);
    }
  },
};

// The Story's form in its holder, and a known rule's in the one beside it.
function renderBesideKnown(ruleId: string) {
  return renderInProvider(
    <>
      <div data-testid={KNOWN_HOLDER}>
        <RuleFormModal open ruleId={EXACT_RULE.id} onClose={noop} />
      </div>
      <div data-testid={HOLDER}>
        <RuleFormModal open ruleId={ruleId} onClose={noop} />
      </div>
    </>,
  );
}

// An id that names no rule renders nothing.
export const UnknownRule: Story = {
  args: { ruleId: UNKNOWN_ID },
  render: ({ ruleId }) => renderBesideKnown(ruleId),
  play: async ({ canvasElement }) => {
    await expectNothing(canvasElement);
  },
};

// An empty id names no rule either.
export const EmptyRuleId: Story = {
  args: { ruleId: '' },
  render: ({ ruleId }) => renderBesideKnown(ruleId),
  play: async ({ canvasElement }) => {
    await expectNothing(canvasElement);
  },
};

// Closed, the form of a known rule renders nothing.
export const Closed: Story = {
  args: { open: false },
  render: (args) =>
    renderInProvider(
      <div data-testid={HOLDER}>
        <RuleFormModal {...args} />
      </div>,
    ),
  play: async ({ canvasElement }) => {
    const holder = await within(canvasElement).findByTestId(HOLDER);
    await expect(holder.childNodes.length, 'nothing').toBe(0);
  },
};

// Cancel calls onClose and saves nothing.
export const Cancel: Story = {
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await chooseContains(dialog);
    await typePattern(dialog);
    await userEvent.click(buttonOf(dialog, CANCEL));
    await expectClosedOnce(args.onClose);
  },
};

// The Modal's close button calls onClose and saves nothing.
export const CloseButton: Story = {
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await chooseContains(dialog);
    await typePattern(dialog);
    await userEvent.click(buttonOf(dialog, CLOSE));
    await expectClosedOnce(args.onClose);
  },
};

// Esc calls onClose and saves nothing.
export const Escape: Story = {
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await chooseContains(dialog);
    await typePattern(dialog);
    await userEvent.keyboard('{Escape}');
    await expectClosedOnce(args.onClose);
  },
};

// A click on the backdrop, outside the panel, calls onClose and saves nothing.
export const BackdropClick: Story = {
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await chooseContains(dialog);
    await typePattern(dialog);
    const backdrop = document.elementFromPoint(CORNER, CORNER);
    if (backdrop === null) {
      throw new Error('nothing under the pointer');
    }
    await expect(backdrop.contains(dialog), 'behind the panel').toBe(true);
    await userEvent.click(backdrop);
    await expectClosedOnce(args.onClose);
  },
};

// A second opening of the same rule starts from its stored match.
export const ReopeningRestoresTheMatch: Story = {
  render: () => renderInProvider(<Reopening />),
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await chooseContains(dialog);
    await userEvent.click(buttonOf(dialog, CANCEL));
    await clickOpener(canvasElement, OPEN_THE_FORM);
    await expect(
      radioOf(await findDialog(canvasElement), EXACT),
      'the stored match',
    ).toBeChecked();
  },
};

// A second opening of the same rule starts from its stored pattern.
export const ReopeningRestoresThePattern: Story = {
  render: () => renderInProvider(<Reopening />),
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await typePattern(dialog);
    await userEvent.click(buttonOf(dialog, CANCEL));
    await clickOpener(canvasElement, OPEN_THE_FORM);
    await expect(
      patternInputOf(await findDialog(canvasElement)),
      'the stored pattern',
    ).toHaveValue(EXACT_RULE.pattern);
  },
};

// A second opening of the same rule starts from its stored field.
export const ReopeningRestoresTheField: Story = {
  render: () => renderInProvider(<Reopening />),
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await choose(dialog, FIELD, KLARNA_PURPOSE);
    await userEvent.click(buttonOf(dialog, CANCEL));
    await clickOpener(canvasElement, OPEN_THE_FORM);
    await expect(
      await findSelect(await findDialog(canvasElement), FIELD),
      'the stored field',
    ).toHaveDisplayValue(MERCHANT);
  },
};

// A second opening of the same rule starts from its stored category.
export const ReopeningRestoresTheCategory: Story = {
  render: () => renderInProvider(<Reopening />),
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await choose(dialog, CATEGORY, CASH);
    await userEvent.click(buttonOf(dialog, CANCEL));
    await clickOpener(canvasElement, OPEN_THE_FORM);
    await expect(
      await findSelect(await findDialog(canvasElement), CATEGORY),
      'the stored category',
    ).toHaveDisplayValue('Groceries');
  },
};

// Another ruleId while the form is open drops the field chosen and shows that
// rule's stored one.
export const SwitchingRuleShowsItsField: Story = {
  render: () => renderInProvider(<Switching otherId={KLARNA_RULE.id} />),
  play: async ({ canvasElement }) => {
    await choose(await findDialog(canvasElement), FIELD, PAYPAL_PURPOSE);
    await clickOpener(canvasElement, EDIT_THE_OTHER);
    await expect(
      await findSelect(await findDialog(canvasElement), FIELD),
      'the field of the other rule',
    ).toHaveDisplayValue(KLARNA_RULE.field);
  },
};

// Another ruleId while the form is open drops the category chosen and shows
// that rule's stored one.
export const SwitchingRuleShowsItsCategory: Story = {
  render: () => renderInProvider(<Switching otherId={KLARNA_RULE.id} />),
  play: async ({ canvasElement }) => {
    await choose(await findDialog(canvasElement), CATEGORY, CASH);
    await clickOpener(canvasElement, EDIT_THE_OTHER);
    await expect(
      await findSelect(await findDialog(canvasElement), CATEGORY),
      'the category of the other rule',
    ).toHaveDisplayValue(KLARNA_RULE.category);
  },
};

// Another ruleId while the form is open shows that rule's stored match.
export const SwitchingRuleShowsItsMatch: Story = {
  render: () => renderInProvider(<Switching otherId={CONTAINS_RULE.id} />),
  play: async ({ canvasElement }) => {
    await findDialog(canvasElement);
    await clickOpener(canvasElement, EDIT_THE_OTHER);
    await expect(
      radioOf(await findDialog(canvasElement), CONTAINS),
      'the match of the other rule',
    ).toBeChecked();
  },
};

// Another ruleId while the form is open drops the pattern typed and shows that
// rule's stored one, also when both rules have the same match.
export const SwitchingRuleShowsItsPattern: Story = {
  render: () => renderInProvider(<Switching otherId={OTHER_EXACT_RULE.id} />),
  play: async ({ canvasElement }) => {
    await typePattern(await findDialog(canvasElement));
    await clickOpener(canvasElement, EDIT_THE_OTHER);
    await expect(
      patternInputOf(await findDialog(canvasElement)),
      'the pattern of the other rule',
    ).toHaveValue(OTHER_EXACT_RULE.pattern);
  },
};

// Save rule is disabled while the pattern is empty or only spaces, and enabled
// for a text.
export const SaveNeedsAPattern: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    const pattern = patternInputOf(dialog);
    const save = buttonOf(dialog, SAVE_RULE);
    await expect(save, 'the stored pattern').toBeEnabled();

    await userEvent.clear(pattern);
    await expect(save, 'no pattern').toBeDisabled();
    await expectButton(canvasElement, dialog, SAVE_RULE, 'save-rule-disabled');

    await typePattern(dialog, BLANK_PATTERN);
    await expect(save, 'only spaces').toBeDisabled();

    await typePattern(dialog);
    await expect(save, 'a pattern').toBeEnabled();
  },
};

// Save rule sends one rules:update with all four changed values, the pattern
// without its outer spaces, then calls onClose once. The values are changed
// from the first to the last, so a later choice that resets an earlier one
// fails here, and the other way round in the next Story.
export const Save: Story = {
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await editAll(dialog);
    await pressSave(dialog);
    await expectSavedOnce(canvasElement, args.onClose, EDITED_UPDATE);
  },
};

// The same with the values of another rule changed from the last to the first.
export const SaveEditedInReverse: Story = {
  args: { ruleId: KLARNA_RULE.id },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await choose(dialog, CATEGORY, CASH);
    await choose(dialog, FIELD, PAYPAL_PURPOSE);
    await typePattern(dialog, SPACED_PATTERN);
    await userEvent.click(radioOf(dialog, EXACT));
    await pressSave(dialog);
    await expectSavedOnce(canvasElement, args.onClose, {
      id: KLARNA_RULE.id,
      match: 'exact',
      pattern: TRIMMED_PATTERN,
      field: 'paypalPurpose',
      categoryId: 'cash',
    });
  },
};

// The Built-in rule saved unchanged sends its stored values, the fourth field
// included.
export const SaveBuiltInRuleUnchanged: Story = {
  args: { ruleId: BUILT_IN_RULE.id },
  play: async ({ args, canvasElement }) => {
    await pressSave(await findDialog(canvasElement));
    await expectSavedOnce(canvasElement, args.onClose, {
      id: BUILT_IN_RULE.id,
      match: 'contains',
      pattern: 'Bargeld · Geldautomat · ATM',
      field: 'merchantAndPurpose',
      categoryId: 'cash',
    });
  },
};

// A rule made equal to another one, in its pattern and every other value, is
// stored like any other.
export const SaveAPatternOfAnotherRule: Story = {
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await typePattern(dialog, OTHER_EXACT_RULE.pattern);
    await choose(dialog, CATEGORY, 'Pets');
    await pressSave(dialog);
    await expectSavedOnce(canvasElement, args.onClose, {
      id: EXACT_RULE.id,
      match: 'exact',
      pattern: OTHER_EXACT_RULE.pattern,
      field: 'merchant',
      categoryId: 'pets',
    });
  },
};

// onClose waits for the answer: not called while the update is pending, and
// called once it is stored.
export const SaveClosesOnceStored: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: SAMPLE_RULES,
      pending: ['rules:update'],
    });
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await editAll(dialog);
    await pressSave(dialog);
    await waitForUpdate(EDITED_UPDATE);
    await expect(args.onClose, 'still open').not.toHaveBeenCalled();

    bridge?.release('rules:update');
    await expectSavedOnce(canvasElement, args.onClose, EDITED_UPDATE);
  },
};

// A second press while the update is pending sends no second request, neither
// at once nor after the answer.
export const SecondPressWhilePending: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: SAMPLE_RULES,
      pending: ['rules:update'],
    });
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await editAll(dialog);
    await pressSave(dialog);
    await waitForUpdate(EDITED_UPDATE);

    await pressSave(dialog);
    await expect(updatesSent(), 'no second request').toHaveLength(1);
    await expect(args.onClose, 'still open').not.toHaveBeenCalled();

    bridge?.release('rules:update');
    await expectSavedOnce(canvasElement, args.onClose, EDITED_UPDATE);
  },
};

// Nothing on screen, the snackbars included, changes while the update is
// pending, neither after the first press nor after a second one.
export const UnchangedWhilePending: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: SAMPLE_RULES,
      pending: ['rules:update'],
    });
  },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await editAll(dialog);
    const before = canvasElement.cloneNode(true);

    for (const press of ['first press', 'second press']) {
      await pressSave(dialog);
      await waitFor(async () => {
        await expect(updatesSent().length, 'an update sent').toBeGreaterThan(0);
      });
      await expect(
        canvasElement.isEqualNode(before),
        `${press}: nothing on screen changed`,
      ).toBe(true);
      await expectValues(dialog, EDITED_VALUES, press);
    }
  },
};

// A rejected update keeps the form open as entered, the outer spaces of the
// pattern included, and shows the error snackbar in the Notifications region:
// tone error, "Couldn't save the rule" and the close button only.
export const RejectedSave: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: SAMPLE_RULES,
      failing: ['rules:update'],
    });
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await editAll(dialog);
    await pressSave(dialog);

    await waitForSnackbars(canvasElement, [SAVE_ERROR]);
    await expect(
      findNotifications(canvasElement).isEqualNode(
        findReference(canvasElement, 'save-error'),
      ),
      'the error snackbar, its title and a close button only',
    ).toBe(true);
    await waitForUpdate(EDITED_UPDATE);
    await expect(await findDialog(canvasElement), 'the same form').toBe(dialog);
    await expectValues(dialog, EDITED_VALUES, 'as entered');
    await expect(buttonOf(dialog, SAVE_RULE), 'a retry').toBeEnabled();
    await expect(args.onClose, 'still open').not.toHaveBeenCalled();
  },
};

// A rejected update, then a successful one: the error takes the place of an
// earlier one under its key, the success removes it, and the other snackbars
// shown beside it stay.
export const SaveAfterRejectedSave: Story = {
  render: (args) =>
    renderInProvider(
      <>
        <OtherSnackbars earlierKey={SAVE_ERROR_KEY} />
        <RuleFormModal {...args} />
      </>,
    ),
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: SAMPLE_RULES,
      failing: ['rules:update'],
    });
  },
  play: async ({ args, canvasElement }) => {
    const dialog = await findDialog(canvasElement);
    await clickOpener(canvasElement, SHOW_OTHERS);
    await waitForSnackbars(canvasElement, [
      OTHER_TITLE,
      OTHER_KEYED_TITLE,
      EARLIER_TITLE,
    ]);
    await editAll(dialog);
    await pressSave(dialog);
    await waitForSnackbars(canvasElement, [
      OTHER_TITLE,
      OTHER_KEYED_TITLE,
      SAVE_ERROR,
    ]);
    await expect(args.onClose, 'still open').not.toHaveBeenCalled();

    // The next update succeeds.
    bridge = installFakeCategories(SAMPLE_CATEGORIES, { rules: SAMPLE_RULES });
    await pressSave(dialog);

    await waitForUpdate(EDITED_UPDATE);
    await waitFor(async () => {
      await expect(args.onClose, 'onClose').toHaveBeenCalledTimes(1);
    });
    await waitForSnackbars(canvasElement, [OTHER_TITLE, OTHER_KEYED_TITLE]);
  },
};
