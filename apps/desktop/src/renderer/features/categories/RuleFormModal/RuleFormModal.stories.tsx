import type { ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { FormField } from '../../../components/FormField/FormField.tsx';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Input } from '../../../primitives/Input/Input.tsx';
import { Segmented } from '../../../primitives/Segmented/Segmented.tsx';
import { cloneWithoutLinks } from '../../../test-support/cloneWithoutLinks/cloneWithoutLinks.ts';
import {
  installFakeCategories,
  SAMPLE_CATEGORIES,
  SAMPLE_RULES,
} from '../../../test-support/fakeCategories/fakeCategories.ts';
import { findReference } from '../../../test-support/findReference/findReference.ts';
import { readTexts } from '../../../test-support/readTexts/readTexts.ts';
import { setViewport } from '../../../test-support/setViewport/setViewport.ts';
import { takeElementAt } from '../../../test-support/takeElementAt/takeElementAt.ts';
import { CategoriesProvider } from '../useCategories/useCategories.tsx';
import { useRules } from '../useRules/useRules.tsx';
import { RuleFormModal } from './RuleFormModal.tsx';

// RuleList.dc.html's preview frame.
const PREVIEW = { width: 720, height: 800 };

// The Modal of RuleList.dc.html, at the Modal's default width: 460 px with a
// 1 px outline and --space-6 inside it (20.4 px at 0.85x density), --space-4
// between its rows, and --space-2 between its two actions.
const WIDTH = 460;
const INSET = 1 + 20.4;
const ROW_GAP = 13.6;
const ACTIONS_GAP = 6.8;
// Segmented.dc.html at its md size, inside a 1 px border.
const SEGMENTED_HEIGHT = 36;
const SEGMENTED_BORDER = 1;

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
const CANCEL = 'Cancel';
const SAVE_RULE = 'Save rule';

const MATCH_OPTIONS = [
  { value: 'exact', label: EXACT },
  { value: 'contains', label: CONTAINS },
];

// Two of the sample rules, one of each match.
const EXACT_RULE = { id: 'u1', pattern: 'rewe markt' };
const CONTAINS_RULE = { id: 'u3', pattern: 'AMAZON' };
const UNKNOWN_ID = 'invented-unknown';

const TYPED_PATTERN = 'Invented Books';

// What holds the form of the Story, and the form of a known rule beside it.
const HOLDER = 'holder';
const KNOWN_HOLDER = 'known-holder';

function noop(): void {
  // The reference controls are never used.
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
    ['cancel', <Button variant="secondary" label={CANCEL} />],
    ['save-rule', <Button variant="primary" icon="check" label={SAVE_RULE} />],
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

function renderInProvider(content: ReactNode) {
  return (
    <CategoriesProvider>
      <WhenReady>{content}</WhenReady>
      <References />
    </CategoriesProvider>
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

function groupOf(dialog: HTMLElement): HTMLElement {
  return within(fieldOf(dialog, MATCH_TYPE)).getByRole('radiogroup');
}

function radiosOf(container: Element): Element[] {
  return [...container.querySelectorAll('[role="radio"]')];
}

function boxOf(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

// Every text of the form, in order, with the hint of the chosen match.
function textsWith(hint: string): string[] {
  return [
    TITLE,
    SUBTITLE,
    MATCH_TYPE,
    EXACT,
    CONTAINS,
    hint,
    PATTERN,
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

async function expectPattern(
  canvasElement: HTMLElement,
  dialog: HTMLElement,
  testId: string,
): Promise<void> {
  await expect(
    cloneWithoutLinks(fieldOf(dialog, PATTERN)).isEqualNode(
      cloneWithoutLinks(findReference(canvasElement, testId)),
    ),
    `${testId} as RuleList.dc.html draws it`,
  ).toBe(true);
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
  args: { ruleId: EXACT_RULE.id },
  beforeEach: async () => {
    installFakeCategories(SAMPLE_CATEGORIES, { rules: SAMPLE_RULES });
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

// The panel at the Modal's default width, its rows --space-4 apart: the two
// fields over the full width, then the actions, --space-2 apart at the right.
// The match control is 36 px high and as wide as its options, not as its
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

    const cancel = boxOf(buttonOf(dialog, CANCEL));
    const save = boxOf(buttonOf(dialog, SAVE_RULE));
    await expect(save.top - pattern.bottom, 'pattern to actions').toBeCloseTo(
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

// The Story's form in its holder, and a known rule's in the one beside it.
function renderBesideKnown(ruleId: string) {
  return renderInProvider(
    <>
      <div data-testid={KNOWN_HOLDER}>
        <RuleFormModal ruleId={EXACT_RULE.id} />
      </div>
      <div data-testid={HOLDER}>
        <RuleFormModal ruleId={ruleId} />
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
