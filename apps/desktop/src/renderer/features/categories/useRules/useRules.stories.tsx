import type { Category, Rule, RuleUpdate } from '@dashcash/contract';
import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import {
  installFakeBridge,
  type FakeBridge,
} from '../../../test-support/fakeBridge/fakeBridge.ts';
import {
  installFakeCategories,
  SAMPLE_CATEGORIES,
  SAMPLE_RULES,
} from '../../../test-support/fakeCategories/fakeCategories.ts';
import {
  CategoriesProvider,
  useCategories,
} from '../useCategories/useCategories.tsx';
import { useRules } from './useRules.tsx';

// The proof of the rules the categories provider reads: a small consumer inside
// the provider shows the status of the rules with their patterns, and the
// status of the categories with their names, over the fake categories helper.
// The two statuses are independent: either read may be pending or have failed
// while the other is ready.

// The patterns of SAMPLE_RULES, written out again, in their order.
const EXPECTED_PATTERNS = [
  'Bargeld · Geldautomat · ATM',
  'rewe markt',
  'LIDL',
  'AMAZON',
  'zooplus',
  'DB VERTRIEB',
  'ARAL',
  'spotify',
  'lieferando',
  'kickstarter',
  'stadtwerke nord',
  'telefonica germany',
  'petprotect',
];

const EXPECTED_CATEGORY_NAMES = SAMPLE_CATEGORIES.map(({ name }) => name);

const RULES_NAME = 'Rules';

const CATEGORIES_NAME = 'Categories';

// How long a story gives the page to answer before it checks that nothing
// more happened.
const SETTLE_MS = 50;

// The Fake bridge the story installed before the provider mounted.
let bridge: FakeBridge;

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

// A small consumer: the rules' status and patterns, then the categories' status
// and names.
function RulesReader() {
  const { status, rules } = useRules();
  const { status: categoriesStatus, categories } = useCategories();
  return (
    <div>
      <p>{`Rules: ${status}`}</p>
      <ul aria-label={RULES_NAME}>
        {rules.map((rule: Rule) => (
          <li key={rule.id}>{rule.pattern}</li>
        ))}
      </ul>
      <p>{`Categories: ${categoriesStatus}`}</p>
      <ul aria-label={CATEGORIES_NAME}>
        {categories.map((category) => (
          <li key={category.id}>{category.name}</li>
        ))}
      </ul>
    </div>
  );
}

// The lines of the consumer's list with this name, in order.
function listed(canvasElement: HTMLElement, name: string): (string | null)[] {
  const list = within(canvasElement).getByRole('list', { name });
  return within(list)
    .queryAllByRole('listitem')
    .map((item) => item.textContent);
}

// Three invented categories, with the counts of the rules below.
const CATEGORIES: Category[] = [
  {
    id: 'c101',
    name: 'Invented Books',
    colour: 1,
    kind: 'variable',
    builtIn: false,
    transactionCount: 12,
    ruleCount: 2,
  },
  {
    id: 'c102',
    name: 'Invented Bread',
    colour: 2,
    kind: 'variable',
    builtIn: false,
    transactionCount: 7,
    ruleCount: 0,
  },
  {
    id: 'c103',
    name: 'Invented Coins',
    colour: 3,
    kind: 'variable',
    builtIn: false,
    transactionCount: 3,
    ruleCount: 1,
  },
];

// Three invented rules: UPDATE changes the one in the middle.
const RULES: Rule[] = [
  {
    id: 'u101',
    match: 'exact',
    pattern: 'invented reader',
    field: 'merchant',
    categoryId: 'c101',
    builtIn: false,
    hits: 9,
  },
  {
    id: 'u102',
    match: 'contains',
    pattern: 'INVENTED BAKERY',
    field: 'paypalPurpose',
    categoryId: 'c101',
    builtIn: false,
    hits: 7,
  },
  {
    id: 'u103',
    match: 'contains',
    pattern: 'INVENTED MINT',
    field: 'merchant',
    categoryId: 'c103',
    builtIn: false,
    hits: 3,
  },
];

// Changes everything a rule's update can change; the category goes from
// Invented Books to Invented Bread.
const UPDATE: RuleUpdate = {
  id: 'u102',
  match: 'exact',
  pattern: 'invented baker',
  field: 'merchant',
  categoryId: 'c102',
};

const RULE_LINES = [
  'exact, invented reader, merchant, c101',
  'contains, INVENTED BAKERY, paypalPurpose, c101',
  'contains, INVENTED MINT, merchant, c103',
];

const UPDATED_RULE_LINES = [
  'exact, invented reader, merchant, c101',
  'exact, invented baker, merchant, c102',
  'contains, INVENTED MINT, merchant, c103',
];

const COUNT_LINES = [
  'Invented Books: 2',
  'Invented Bread: 0',
  'Invented Coins: 1',
];

const UPDATED_COUNT_LINES = [
  'Invented Books: 1',
  'Invented Bread: 1',
  'Invented Coins: 1',
];

// The rule the deleting stories delete: the one in the middle, of Invented
// Books.
const DELETED_ID = 'u102';

const RULE_LINES_AFTER_DELETE = [
  'exact, invented reader, merchant, c101',
  'contains, INVENTED MINT, merchant, c103',
];

const COUNT_LINES_AFTER_DELETE = [
  'Invented Books: 1',
  'Invented Bread: 0',
  'Invented Coins: 1',
];

// A consumer for the writes: both statuses, each rule with everything an update
// changes, and each category with its count of rules.
function RulesAndCountsReader() {
  const { status, rules } = useRules();
  const { status: categoriesStatus, categories } = useCategories();
  return (
    <div>
      <p>{`Rules: ${status}`}</p>
      <ul aria-label={RULES_NAME}>
        {rules.map(({ id, match, pattern, field, categoryId }) => (
          <li key={id}>{`${match}, ${pattern}, ${field}, ${categoryId}`}</li>
        ))}
      </ul>
      <p>{`Categories: ${categoriesStatus}`}</p>
      <ul aria-label={CATEGORIES_NAME}>
        {categories.map(({ id, name, ruleCount }) => (
          <li key={id}>{`${name}: ${String(ruleCount)}`}</li>
        ))}
      </ul>
    </div>
  );
}

const UPDATE_BUTTON = 'Update the rule';

const DELETE_BUTTON = 'Delete the rule';

type WriteButtonProps = {
  label: string;
  write: () => Promise<void>;
  onResolved?: (() => void) | undefined;
};

// A button that sends a write, and the outcome of that write's promise.
function WriteButton({ label, write, onResolved }: WriteButtonProps) {
  const [outcome, setOutcome] = useState('none');

  async function send(): Promise<void> {
    setOutcome('pending');
    try {
      await write();
      onResolved?.();
      setOutcome('resolved');
    } catch {
      setOutcome('rejected');
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          void send();
        }}
      >
        {label}
      </button>
      <p>{`Write: ${outcome}`}</p>
    </div>
  );
}

// A small writer: sends UPDATE through the provider.
function RuleWriter({ onResolved }: { onResolved?: () => void }) {
  const { updateRule } = useRules();
  return (
    <WriteButton
      label={UPDATE_BUTTON}
      write={() => updateRule(UPDATE)}
      onResolved={onResolved}
    />
  );
}

// A small writer: deletes the rule of DELETED_ID through the provider.
function RuleDeleter({ onResolved }: { onResolved?: () => void }) {
  const { deleteRule } = useRules();
  return (
    <WriteButton
      label={DELETE_BUTTON}
      write={() => deleteRule(DELETED_ID)}
      onResolved={onResolved}
    />
  );
}

function ReaderAndWriter() {
  return (
    <CategoriesProvider>
      <RulesAndCountsReader />
      <RuleWriter />
    </CategoriesProvider>
  );
}

function ReaderAndDeleter() {
  return (
    <CategoriesProvider>
      <RulesAndCountsReader />
      <RuleDeleter />
    </CategoriesProvider>
  );
}

// Waits until both first reads have made the provider ready, then presses the
// button with this name.
async function pressOnceReady(
  canvasElement: HTMLElement,
  name: string,
): Promise<void> {
  const canvas = within(canvasElement);
  await expect(await canvas.findByText('Rules: ready')).toBeVisible();
  await expect(await canvas.findByText('Categories: ready')).toBeVisible();
  await userEvent.click(canvas.getByRole('button', { name }));
}

function updateOnceReady(canvasElement: HTMLElement): Promise<void> {
  return pressOnceReady(canvasElement, UPDATE_BUTTON);
}

function deleteOnceReady(canvasElement: HTMLElement): Promise<void> {
  return pressOnceReady(canvasElement, DELETE_BUTTON);
}

// The Channels the Fake bridge was asked on, in order.
function channelsAsked(): string[] {
  return bridge.requests.map((request) => request.channel);
}

// Waits until this Channel has been asked twice: at mount and after the write.
async function waitForReReadOf(channel: string): Promise<void> {
  await waitFor(async () => {
    await expect(
      channelsAsked().filter((asked) => asked === channel),
      `${channel} asked for again`,
    ).toHaveLength(2);
  });
}

type Hold = { released: Promise<void>; release: () => void };

// Keeps an answer of the Fake bridge back until the story releases it.
function holdAnswer(): Hold {
  let release: () => void = () => undefined;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { released, release };
}

// The two re-reads after a write, held before the story renders.
let rulesHold: Hold;
let categoriesHold: Hold;

// What happened after the write, in order: each answer the story released, and
// the write's promise resolving.
let events: string[];

// What the two re-reads answer after UPDATE.
function updatedRules(): Rule[] {
  return RULES.map((rule) =>
    rule.id === UPDATE.id ? { ...rule, ...UPDATE } : { ...rule },
  );
}

function updatedCategories(): Category[] {
  const counts: Record<string, number> = { c101: 1, c102: 1 };
  return CATEGORIES.map((category) => ({
    ...category,
    ruleCount: counts[category.id] ?? category.ruleCount,
  }));
}

// What the two re-reads answer after the delete of DELETED_ID.
function rulesAfterDelete(): Rule[] {
  return RULES.filter(({ id }) => id !== DELETED_ID).map((rule) => ({
    ...rule,
  }));
}

function categoriesAfterDelete(): Category[] {
  return CATEGORIES.map((category) => ({
    ...category,
    ruleCount: category.id === 'c101' ? 1 : category.ruleCount,
  }));
}

// A Fake bridge whose first rules:list and categories:list answer RULES and
// CATEGORIES and whose every later one, the re-read after a write, answers as
// given; rules:update and rules:delete succeed.
function installWithReReads(
  reReadRules: () => Rule[] | Promise<Rule[]>,
  reReadCategories: () => Category[] | Promise<Category[]>,
): FakeBridge {
  let ruleReads = 0;
  let categoryReads = 0;
  return installFakeBridge({
    'rules:list': () => {
      ruleReads += 1;
      return ruleReads === 1
        ? RULES.map((rule) => ({ ...rule }))
        : reReadRules();
    },
    'categories:list': () => {
      categoryReads += 1;
      return categoryReads === 1
        ? CATEGORIES.map((category) => ({ ...category }))
        : reReadCategories();
    },
    'rules:update': () => undefined,
    'rules:delete': () => undefined,
  });
}

const KEEP = 'Keep the function';

// Keeps updateRule and deleteRule at the press of its button, then says with
// every render whether each is still the function it kept. It renders together
// with the consumer, so what it says is as new as the lists on screen.
function FunctionKeeper() {
  const state = useRules();
  const [kept, setKept] = useState<ReturnType<typeof useRules> | null>(null);
  return (
    <div>
      <button
        type="button"
        onClick={() => {
          setKept(state);
        }}
      >
        {KEEP}
      </button>
      {kept !== null && (
        <>
          <p>
            {`updateRule: ${state.updateRule === kept.updateRule ? 'the same' : 'another'}`}
          </p>
          <p>
            {`deleteRule: ${state.deleteRule === kept.deleteRule ? 'the same' : 'another'}`}
          </p>
        </>
      )}
    </div>
  );
}

const meta = {
  title: 'Features/useRules',
  render: () => (
    <CategoriesProvider>
      <RulesReader />
    </CategoriesProvider>
  ),
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, { rules: SAMPLE_RULES });
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

// While rules:list is pending the rules stay loading, with none listed.
export const Loading: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: SAMPLE_RULES,
      pending: ['rules:list'],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Rules: loading')).toBeVisible();

    await pause(SETTLE_MS);

    await expect(canvas.getByText('Rules: loading')).toBeVisible();
    await expect(listed(canvasElement, RULES_NAME)).toEqual([]);
  },
};

// Once rules:list answers, the rules are ready, in the order the Bridge gave
// them.
export const Ready: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Rules: ready')).toBeVisible();

    await expect(listed(canvasElement, RULES_NAME)).toEqual(EXPECTED_PATTERNS);
  },
};

// A rejecting rules:list leaves the rules failed, with none listed.
export const Failed: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: SAMPLE_RULES,
      failing: ['rules:list'],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Rules: failed')).toBeVisible();

    await expect(listed(canvasElement, RULES_NAME)).toEqual([]);
  },
};

// The rules are ready while categories:list is still pending.
export const RulesReadyWhileCategoriesLoad: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: SAMPLE_RULES,
      pending: ['categories:list'],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Rules: ready')).toBeVisible();

    await pause(SETTLE_MS);

    await expect(canvas.getByText('Rules: ready')).toBeVisible();
    await expect(listed(canvasElement, RULES_NAME)).toEqual(EXPECTED_PATTERNS);
    await expect(canvas.getByText('Categories: loading')).toBeVisible();
    await expect(listed(canvasElement, CATEGORIES_NAME)).toEqual([]);
  },
};

// The rules are ready although categories:list rejected.
export const RulesReadyWhileCategoriesFailed: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: SAMPLE_RULES,
      failing: ['categories:list'],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Categories: failed')).toBeVisible();
    await expect(await canvas.findByText('Rules: ready')).toBeVisible();

    await pause(SETTLE_MS);

    await expect(canvas.getByText('Rules: ready')).toBeVisible();
    await expect(listed(canvasElement, RULES_NAME)).toEqual(EXPECTED_PATTERNS);
    await expect(canvas.getByText('Categories: failed')).toBeVisible();
    await expect(listed(canvasElement, CATEGORIES_NAME)).toEqual([]);
  },
};

// The categories are ready while rules:list is still pending.
export const CategoriesReadyWhileRulesLoad: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: SAMPLE_RULES,
      pending: ['rules:list'],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Categories: ready')).toBeVisible();

    await pause(SETTLE_MS);

    await expect(canvas.getByText('Categories: ready')).toBeVisible();
    await expect(listed(canvasElement, CATEGORIES_NAME)).toEqual(
      EXPECTED_CATEGORY_NAMES,
    );
    await expect(canvas.getByText('Rules: loading')).toBeVisible();
    await expect(listed(canvasElement, RULES_NAME)).toEqual([]);
  },
};

// The categories are ready although rules:list rejected.
export const CategoriesReadyWhileRulesFailed: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(SAMPLE_CATEGORIES, {
      rules: SAMPLE_RULES,
      failing: ['rules:list'],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Rules: failed')).toBeVisible();
    await expect(await canvas.findByText('Categories: ready')).toBeVisible();

    await pause(SETTLE_MS);

    await expect(canvas.getByText('Categories: ready')).toBeVisible();
    await expect(listed(canvasElement, CATEGORIES_NAME)).toEqual(
      EXPECTED_CATEGORY_NAMES,
    );
    await expect(canvas.getByText('Rules: failed')).toBeVisible();
    await expect(listed(canvasElement, RULES_NAME)).toEqual([]);
  },
};

// Reading both states asks for each list once at mount, with no request value,
// and not again once both are ready: useRules makes no read of its own.
export const OneReadOfEachAtMount: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Rules: ready')).toBeVisible();
    await expect(await canvas.findByText('Categories: ready')).toBeVisible();

    await pause(SETTLE_MS);

    await expect(bridge.requests).toEqual([
      { channel: 'categories:list', request: undefined },
      { channel: 'rules:list', request: undefined },
    ]);
  },
};

// updateRule sends the update it is given, then re-reads the rules and the
// categories: once it resolves, the changed rule stands in its place and both
// categories' counts are right.
export const UpdateRuleReReads: Story = {
  render: ReaderAndWriter,
  beforeEach: () => {
    bridge = installFakeCategories(CATEGORIES, { rules: RULES });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await updateOnceReady(canvasElement);

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(listed(canvasElement, RULES_NAME)).toEqual(UPDATED_RULE_LINES);
    await expect(listed(canvasElement, CATEGORIES_NAME)).toEqual(
      UPDATED_COUNT_LINES,
    );
    await expect(canvas.getByText('Rules: ready')).toBeVisible();
    await expect(canvas.getByText('Categories: ready')).toBeVisible();
    await expect(
      bridge.requests,
      'the write, then the rules, then the categories',
    ).toEqual([
      { channel: 'categories:list', request: undefined },
      { channel: 'rules:list', request: undefined },
      { channel: 'rules:update', request: UPDATE },
      { channel: 'rules:list', request: undefined },
      { channel: 'categories:list', request: undefined },
    ]);
  },
};

// After an update categories:list is asked for only once the re-read of the
// rules has settled: while the story holds that answer, rules:list is the last
// request.
export const UpdateRuleReReadsTheRulesFirst: Story = {
  render: ReaderAndWriter,
  beforeEach: () => {
    rulesHold = holdAnswer();
    bridge = installWithReReads(
      () => rulesHold.released.then(updatedRules),
      updatedCategories,
    );
  },
  play: async ({ canvasElement }) => {
    await updateOnceReady(canvasElement);

    await waitForReReadOf('rules:list');
    await expect(channelsAsked(), 'while the rules are held').toEqual([
      'categories:list',
      'rules:list',
      'rules:update',
      'rules:list',
    ]);

    rulesHold.release();

    await waitForReReadOf('categories:list');
    await expect(channelsAsked(), 'once the rules have settled').toEqual([
      'categories:list',
      'rules:list',
      'rules:update',
      'rules:list',
      'categories:list',
    ]);
  },
};

// updateRule resolves only once both re-reads have settled: the story releases
// the rules, then the categories, and the update resolves after both.
export const UpdateRuleWaitsForBothReReads: Story = {
  render: () => (
    <CategoriesProvider>
      <RulesAndCountsReader />
      <RuleWriter
        onResolved={() => {
          events.push('the update resolved');
        }}
      />
    </CategoriesProvider>
  ),
  beforeEach: () => {
    events = [];
    rulesHold = holdAnswer();
    categoriesHold = holdAnswer();
    bridge = installWithReReads(
      () => rulesHold.released.then(updatedRules),
      () => categoriesHold.released.then(updatedCategories),
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await updateOnceReady(canvasElement);

    await waitForReReadOf('rules:list');
    events.push('the rules answered');
    rulesHold.release();

    await waitForReReadOf('categories:list');
    events.push('the categories answered');
    categoriesHold.release();

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(events, 'the update resolved last').toEqual([
      'the rules answered',
      'the categories answered',
      'the update resolved',
    ]);
  },
};

// A re-read of the rules that rejects after an update leaves only the rules
// failed: the categories are re-read all the same, with their new counts, and
// updateRule still resolves.
export const FailedRulesReReadAfterUpdateRule: Story = {
  render: ReaderAndWriter,
  beforeEach: () => {
    bridge = installWithReReads(() => {
      throw new Error('the re-read of the rules fails');
    }, updatedCategories);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await updateOnceReady(canvasElement);

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(await canvas.findByText('Rules: failed')).toBeVisible();
    await expect(canvas.getByText('Categories: ready')).toBeVisible();
    await expect(listed(canvasElement, CATEGORIES_NAME)).toEqual(
      UPDATED_COUNT_LINES,
    );
    await expect(
      channelsAsked(),
      'the categories after the failed rules',
    ).toEqual([
      'categories:list',
      'rules:list',
      'rules:update',
      'rules:list',
      'categories:list',
    ]);
  },
};

// A re-read of the categories that rejects after an update leaves only the
// categories failed: the changed rule is listed and updateRule still resolves.
export const FailedCategoriesReReadAfterUpdateRule: Story = {
  render: ReaderAndWriter,
  beforeEach: () => {
    bridge = installWithReReads(updatedRules, () => {
      throw new Error('the re-read of the categories fails');
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await updateOnceReady(canvasElement);

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(await canvas.findByText('Categories: failed')).toBeVisible();
    await expect(canvas.getByText('Rules: ready')).toBeVisible();
    await expect(listed(canvasElement, RULES_NAME)).toEqual(UPDATED_RULE_LINES);
  },
};

// A rejected rules:update rejects updateRule, is followed by no re-read, and
// leaves the rules and the counts on screen as they were.
export const RejectedUpdateRuleDoesNotReRead: Story = {
  render: ReaderAndWriter,
  beforeEach: () => {
    bridge = installFakeCategories(CATEGORIES, {
      rules: RULES,
      failing: ['rules:update'],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await updateOnceReady(canvasElement);

    await expect(await canvas.findByText('Write: rejected')).toBeVisible();
    await expect(channelsAsked(), 'no read after the write').toEqual([
      'categories:list',
      'rules:list',
      'rules:update',
    ]);
    await expect(canvas.getByText('Rules: ready')).toBeVisible();
    await expect(listed(canvasElement, RULES_NAME)).toEqual(RULE_LINES);
    await expect(listed(canvasElement, CATEGORIES_NAME)).toEqual(COUNT_LINES);
  },
};

// updateRule is the same function before and after a write that changed both
// lists.
export const UpdateRuleKeptWhenTheListsChange: Story = {
  render: () => (
    <CategoriesProvider>
      <RulesAndCountsReader />
      <RuleWriter />
      <FunctionKeeper />
    </CategoriesProvider>
  ),
  beforeEach: () => {
    bridge = installFakeCategories(CATEGORIES, { rules: RULES });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Rules: ready')).toBeVisible();
    await expect(await canvas.findByText('Categories: ready')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: KEEP }));
    await updateOnceReady(canvasElement);

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(
      listed(canvasElement, RULES_NAME),
      'the rules changed',
    ).toEqual(UPDATED_RULE_LINES);
    await expect(
      listed(canvasElement, CATEGORIES_NAME),
      'the counts changed',
    ).toEqual(UPDATED_COUNT_LINES);
    await expect(canvas.getByText('updateRule: the same')).toBeVisible();
  },
};

// deleteRule sends the id it is given, then re-reads the rules and the
// categories: once it resolves, the rule is gone and its category counts one
// less.
export const DeleteRuleReReads: Story = {
  render: ReaderAndDeleter,
  beforeEach: () => {
    bridge = installFakeCategories(CATEGORIES, { rules: RULES });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await deleteOnceReady(canvasElement);

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(listed(canvasElement, RULES_NAME), 'the rule is gone').toEqual(
      RULE_LINES_AFTER_DELETE,
    );
    await expect(
      listed(canvasElement, CATEGORIES_NAME),
      'its category counts one less',
    ).toEqual(COUNT_LINES_AFTER_DELETE);
    await expect(canvas.getByText('Rules: ready')).toBeVisible();
    await expect(canvas.getByText('Categories: ready')).toBeVisible();
    await expect(
      bridge.requests,
      'the write, then the rules, then the categories',
    ).toEqual([
      { channel: 'categories:list', request: undefined },
      { channel: 'rules:list', request: undefined },
      { channel: 'rules:delete', request: { id: DELETED_ID } },
      { channel: 'rules:list', request: undefined },
      { channel: 'categories:list', request: undefined },
    ]);
  },
};

// After a delete categories:list is asked for only once the re-read of the
// rules has settled: while the story holds that answer, rules:list is the last
// request.
export const DeleteRuleReReadsTheRulesFirst: Story = {
  render: ReaderAndDeleter,
  beforeEach: () => {
    rulesHold = holdAnswer();
    bridge = installWithReReads(
      () => rulesHold.released.then(rulesAfterDelete),
      categoriesAfterDelete,
    );
  },
  play: async ({ canvasElement }) => {
    await deleteOnceReady(canvasElement);

    await waitForReReadOf('rules:list');
    await expect(channelsAsked(), 'while the rules are held').toEqual([
      'categories:list',
      'rules:list',
      'rules:delete',
      'rules:list',
    ]);

    rulesHold.release();

    await waitForReReadOf('categories:list');
    await expect(channelsAsked(), 'once the rules have settled').toEqual([
      'categories:list',
      'rules:list',
      'rules:delete',
      'rules:list',
      'categories:list',
    ]);
  },
};

// deleteRule resolves only once both re-reads have settled: the story releases
// the rules, then the categories, and the delete resolves after both.
export const DeleteRuleWaitsForBothReReads: Story = {
  render: () => (
    <CategoriesProvider>
      <RulesAndCountsReader />
      <RuleDeleter
        onResolved={() => {
          events.push('the delete resolved');
        }}
      />
    </CategoriesProvider>
  ),
  beforeEach: () => {
    events = [];
    rulesHold = holdAnswer();
    categoriesHold = holdAnswer();
    bridge = installWithReReads(
      () => rulesHold.released.then(rulesAfterDelete),
      () => categoriesHold.released.then(categoriesAfterDelete),
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await deleteOnceReady(canvasElement);

    await waitForReReadOf('rules:list');
    events.push('the rules answered');
    rulesHold.release();

    await waitForReReadOf('categories:list');
    events.push('the categories answered');
    categoriesHold.release();

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(events, 'the delete resolved last').toEqual([
      'the rules answered',
      'the categories answered',
      'the delete resolved',
    ]);
  },
};

// A re-read of the rules that rejects after a delete has settled too: the
// categories are re-read all the same, with their new counts, and deleteRule
// still resolves.
export const FailedRulesReReadAfterDeleteRule: Story = {
  render: ReaderAndDeleter,
  beforeEach: () => {
    bridge = installWithReReads(() => {
      throw new Error('the re-read of the rules fails');
    }, categoriesAfterDelete);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await deleteOnceReady(canvasElement);

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(await canvas.findByText('Rules: failed')).toBeVisible();
    await expect(canvas.getByText('Categories: ready')).toBeVisible();
    await expect(listed(canvasElement, CATEGORIES_NAME)).toEqual(
      COUNT_LINES_AFTER_DELETE,
    );
    await expect(
      channelsAsked(),
      'the categories after the failed rules',
    ).toEqual([
      'categories:list',
      'rules:list',
      'rules:delete',
      'rules:list',
      'categories:list',
    ]);
  },
};

// A re-read of the categories that rejects after a delete has settled too: the
// rule is gone and deleteRule still resolves.
export const FailedCategoriesReReadAfterDeleteRule: Story = {
  render: ReaderAndDeleter,
  beforeEach: () => {
    bridge = installWithReReads(rulesAfterDelete, () => {
      throw new Error('the re-read of the categories fails');
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await deleteOnceReady(canvasElement);

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(await canvas.findByText('Categories: failed')).toBeVisible();
    await expect(canvas.getByText('Rules: ready')).toBeVisible();
    await expect(listed(canvasElement, RULES_NAME)).toEqual(
      RULE_LINES_AFTER_DELETE,
    );
  },
};

// A rejected rules:delete rejects deleteRule, is followed by no re-read, and
// keeps the rule and the counts on screen.
export const RejectedDeleteRuleDoesNotReRead: Story = {
  render: ReaderAndDeleter,
  beforeEach: () => {
    bridge = installFakeCategories(CATEGORIES, {
      rules: RULES,
      failing: ['rules:delete'],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await deleteOnceReady(canvasElement);

    await expect(await canvas.findByText('Write: rejected')).toBeVisible();
    await expect(
      channelsAsked(),
      'the write asked for, and no read after it',
    ).toEqual(['categories:list', 'rules:list', 'rules:delete']);
    await expect(canvas.getByText('Rules: ready')).toBeVisible();
    await expect(listed(canvasElement, RULES_NAME), 'the rule kept').toEqual(
      RULE_LINES,
    );
    await expect(listed(canvasElement, CATEGORIES_NAME)).toEqual(COUNT_LINES);
  },
};

// deleteRule is the same function before and after a delete that changed both
// lists.
export const DeleteRuleKeptWhenTheListsChange: Story = {
  render: () => (
    <CategoriesProvider>
      <RulesAndCountsReader />
      <RuleDeleter />
      <FunctionKeeper />
    </CategoriesProvider>
  ),
  beforeEach: () => {
    bridge = installFakeCategories(CATEGORIES, { rules: RULES });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Rules: ready')).toBeVisible();
    await expect(await canvas.findByText('Categories: ready')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: KEEP }));
    await deleteOnceReady(canvasElement);

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(
      listed(canvasElement, RULES_NAME),
      'the rules changed',
    ).toEqual(RULE_LINES_AFTER_DELETE);
    await expect(
      listed(canvasElement, CATEGORIES_NAME),
      'the counts changed',
    ).toEqual(COUNT_LINES_AFTER_DELETE);
    await expect(canvas.getByText('deleteRule: the same')).toBeVisible();
  },
};
