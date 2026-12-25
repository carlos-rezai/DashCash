import type { Rule } from '@dashcash/contract';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import type { FakeBridge } from '../../../test-support/fakeBridge/fakeBridge.ts';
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
