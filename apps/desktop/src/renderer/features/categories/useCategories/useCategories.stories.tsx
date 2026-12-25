import type {
  Category,
  CategoryDraft,
  CategoryMerge,
  CategoryUpdate,
  Rule,
} from '@dashcash/contract';
import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import {
  installFakeBridge,
  type FakeBridge,
} from '../../../test-support/fakeBridge/fakeBridge.ts';
import { installFakeCategories } from '../../../test-support/fakeCategories/fakeCategories.ts';
import { useRules } from '../useRules/useRules.tsx';
import { CategoriesProvider, useCategories } from './useCategories.tsx';

// The proof of the categories provider: a small consumer inside the provider
// shows the status and the categories' names, over the fake categories
// helper. The provider reads categories:list once at mount: loading until
// that read settles, then ready with the list, or failed when it rejects. A
// small writer beside the consumer makes one write, with createCategory,
// updateCategory or mergeCategory, and shows its outcome.

// Invented categories, in an order no sort would give.
const CATEGORIES: Category[] = [
  {
    id: 'c103',
    name: 'Invented Books',
    colour: 21,
    kind: 'variable',
    builtIn: false,
    transactionCount: 7,
    ruleCount: 2,
  },
  {
    id: 'c101',
    name: 'Invented Wages',
    colour: 5,
    kind: 'income',
    builtIn: false,
    transactionCount: 12,
    ruleCount: 0,
  },
  {
    id: 'c102',
    name: 'Invented Coins',
    colour: 33,
    kind: 'fixed',
    builtIn: true,
    transactionCount: 3,
    ruleCount: 1,
  },
];

// The names of CATEGORIES, written out again, in their order.
const EXPECTED_NAMES = ['Invented Books', 'Invented Wages', 'Invented Coins'];

const LIST_NAME = 'Categories';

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

// A small consumer: the status, then the categories' names in a list.
function CategoriesReader() {
  const { status, categories } = useCategories();
  return (
    <div>
      <p>{`Status: ${status}`}</p>
      <ul aria-label={LIST_NAME}>
        {categories.map((category) => (
          <li key={category.id}>{category.name}</li>
        ))}
      </ul>
    </div>
  );
}

// The names the consumer lists, in order.
function listedNames(canvasElement: HTMLElement): (string | null)[] {
  const list = within(canvasElement).getByRole('list', { name: LIST_NAME });
  return within(list)
    .queryAllByRole('listitem')
    .map((item) => item.textContent);
}

// One write the writer makes: its button's label and the call on the
// provider's state.
type Write = {
  label: string;
  send: (state: ReturnType<typeof useCategories>) => Promise<void>;
};

// An invented category the writer creates.
const DRAFT: CategoryDraft = {
  name: 'Invented Plants',
  colour: 12,
  kind: 'fixed',
};

const CREATE = 'Create the category';

const CREATE_WRITE: Write = {
  label: CREATE,
  send: ({ createCategory }) => createCategory(DRAFT),
};

// An invented update the writer sends: another name and another colour for the
// second category.
const UPDATE: CategoryUpdate = {
  id: 'c101',
  name: 'Invented Salary',
  colour: 14,
};

// EXPECTED_NAMES with c101 renamed as UPDATE renames it, in its place.
const UPDATED_NAMES = ['Invented Books', 'Invented Salary', 'Invented Coins'];

const UPDATE_BUTTON = 'Update the category';

const UPDATE_WRITE: Write = {
  label: UPDATE_BUTTON,
  send: ({ updateCategory }) => updateCategory(UPDATE),
};

// An invented merge the writer sends: the second category into the first.
const MERGE: CategoryMerge = { id: 'c101', replacementId: 'c103' };

// EXPECTED_NAMES without c101, which MERGE deletes.
const MERGED_NAMES = ['Invented Books', 'Invented Coins'];

const MERGE_BUTTON = 'Merge the category';

const MERGE_WRITE: Write = {
  label: MERGE_BUTTON,
  send: ({ mergeCategory }) => mergeCategory(MERGE),
};

// A small writer: a button that makes one write through the provider, and the
// outcome of that write's promise.
function CategoriesWriter({ write }: { write: Write }) {
  const state = useCategories();
  const [outcome, setOutcome] = useState('none');
  return (
    <div>
      <button
        type="button"
        onClick={() => {
          setOutcome('pending');
          write.send(state).then(
            () => {
              setOutcome('resolved');
            },
            () => {
              setOutcome('rejected');
            },
          );
        }}
      >
        {write.label}
      </button>
      <p>{`Write: ${outcome}`}</p>
    </div>
  );
}

// The render of a story with a writer for this write beside the consumer.
function renderWithWriter(write: Write) {
  return function ReaderAndWriter() {
    return (
      <CategoriesProvider>
        <CategoriesReader />
        <CategoriesWriter write={write} />
      </CategoriesProvider>
    );
  };
}

// Two invented rules: MERGE moves the first to its replacement and leaves the
// second.
const RULES: Rule[] = [
  {
    id: 'r1',
    match: 'contains',
    pattern: 'Invented Payroll',
    field: 'merchant',
    categoryId: 'c101',
    builtIn: false,
    hits: 12,
  },
  {
    id: 'r2',
    match: 'exact',
    pattern: 'Invented Mint',
    field: 'merchant',
    categoryId: 'c102',
    builtIn: false,
    hits: 3,
  },
];

const RULES_NAME = 'Rules';

// A consumer of the rules: their status, then each pattern with the name of
// its category, or None when the categories do not hold it.
function RulesReader() {
  const { status, rules } = useRules();
  const { categories } = useCategories();
  return (
    <div>
      <p>{`Rules: ${status}`}</p>
      <ul aria-label={RULES_NAME}>
        {rules.map((rule) => (
          <li key={rule.id}>
            {`${rule.pattern}: ${
              categories.find(({ id }) => id === rule.categoryId)?.name ??
              'None'
            }`}
          </li>
        ))}
      </ul>
    </div>
  );
}

// The rules the consumer lists, in order.
function listedRules(canvasElement: HTMLElement): (string | null)[] {
  const list = within(canvasElement).getByRole('list', { name: RULES_NAME });
  return within(list)
    .queryAllByRole('listitem')
    .map((item) => item.textContent);
}

// Both consumers, and a writer that merges.
function ReadersAndMergeWriter() {
  return (
    <CategoriesProvider>
      <CategoriesReader />
      <RulesReader />
      <CategoriesWriter write={MERGE_WRITE} />
    </CategoriesProvider>
  );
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

// The two re-reads after a merge, held before the story renders.
let rulesHold: Hold;
let categoriesHold: Hold;

// What happened after the merge, in order: each answer the story released, and
// the merge's promise resolving.
let events: string[];

// The categories left after MERGE, as the re-read answers them.
function mergedCategories(): Category[] {
  return CATEGORIES.filter(({ id }) => id !== MERGE.id);
}

// A Fake bridge whose first categories:list answers CATEGORIES and whose every
// later one, the re-read after a write, answers as given; the first rules:list
// answers with none and every later one as given, by default with none;
// categories:create, categories:update and categories:merge succeed.
function installWithReRead(
  reRead: () => Category[] | Promise<Category[]>,
  reReadRules: () => Rule[] | Promise<Rule[]> = () => [],
): FakeBridge {
  let reads = 0;
  let ruleReads = 0;
  return installFakeBridge({
    'categories:list': () => {
      reads += 1;
      return reads === 1
        ? CATEGORIES.map((category) => ({ ...category }))
        : reRead();
    },
    'rules:list': () => {
      ruleReads += 1;
      return ruleReads === 1 ? [] : reReadRules();
    },
    'categories:create': () => undefined,
    'categories:update': () => undefined,
    'categories:merge': () => undefined,
  });
}

// The provider's three writes, by name.
const FUNCTION_NAMES = [
  'createCategory',
  'updateCategory',
  'mergeCategory',
] as const;

const KEEP = 'Keep the functions';

const FUNCTIONS_NAME = 'Functions';

// What the keeper lists while each of the three is still the function it kept.
const ALL_THE_SAME = [
  'createCategory: the same',
  'updateCategory: the same',
  'mergeCategory: the same',
];

// Keeps the provider's state at the press of its button, then says with every
// render whether each of the three writes is still the function it kept. It
// renders together with the consumer, so what it says is as new as the status
// and the list on screen.
function FunctionsKeeper() {
  const state = useCategories();
  const [kept, setKept] = useState<ReturnType<typeof useCategories> | null>(
    null,
  );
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
      <ul aria-label={FUNCTIONS_NAME}>
        {kept !== null &&
          FUNCTION_NAMES.map((name) => (
            <li key={name}>
              {`${name}: ${state[name] === kept[name] ? 'the same' : 'another'}`}
            </li>
          ))}
      </ul>
    </div>
  );
}

// What the keeper lists, one line for each of the three writes.
function functionLines(canvasElement: HTMLElement): (string | null)[] {
  const list = within(canvasElement).getByRole('list', {
    name: FUNCTIONS_NAME,
  });
  return within(list)
    .queryAllByRole('listitem')
    .map((item) => item.textContent);
}

// The consumer, a writer that updates, and the keeper.
function ReaderWriterAndKeeper() {
  return (
    <CategoriesProvider>
      <CategoriesReader />
      <CategoriesWriter write={UPDATE_WRITE} />
      <FunctionsKeeper />
    </CategoriesProvider>
  );
}

// Waits until the first read has made the provider ready, then presses the
// writer's button.
async function pressOnceReady(
  canvasElement: HTMLElement,
  write: Write,
): Promise<void> {
  const canvas = within(canvasElement);
  await expect(await canvas.findByText('Status: ready')).toBeVisible();
  await userEvent.click(canvas.getByRole('button', { name: write.label }));
}

const meta = {
  title: 'Features/useCategories',
  render: () => (
    <CategoriesProvider>
      <CategoriesReader />
    </CategoriesProvider>
  ),
  beforeEach: () => {
    bridge = installFakeCategories(CATEGORIES);
  },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

// While categories:list is pending the provider stays loading, with no
// categories.
export const Loading: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(CATEGORIES, {
      pending: ['categories:list'],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Status: loading')).toBeVisible();

    await pause(SETTLE_MS);

    await expect(canvas.getByText('Status: loading')).toBeVisible();
    await expect(listedNames(canvasElement)).toEqual([]);
  },
};

// Once categories:list answers, the provider is ready with the categories in
// the order the Bridge gave them.
export const Ready: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Status: ready')).toBeVisible();

    await expect(listedNames(canvasElement)).toEqual(EXPECTED_NAMES);
  },
};

// A rejecting categories:list leaves the provider failed, with no categories.
export const Failed: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(CATEGORIES, {
      failing: ['categories:list'],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Status: failed')).toBeVisible();

    await expect(listedNames(canvasElement)).toEqual([]);
  },
};

// The provider reads categories:list once at mount, with no request value,
// and not again once it is ready.
export const OneReadAtMount: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Status: ready')).toBeVisible();

    await pause(SETTLE_MS);

    await expect(bridge.requests).toEqual([
      { channel: 'categories:list', request: undefined },
      { channel: 'rules:list', request: undefined },
    ]);
  },
};

// The provider asks for the rules without waiting for the categories: while
// categories:list is still pending, rules:list has been asked for, once and
// after it.
export const RulesAskedWhileCategoriesPending: Story = {
  beforeEach: () => {
    bridge = installFakeCategories(CATEGORIES, {
      pending: ['categories:list'],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Status: loading')).toBeVisible();

    await pause(SETTLE_MS);

    await expect(bridge.requests).toEqual([
      { channel: 'categories:list', request: undefined },
      { channel: 'rules:list', request: undefined },
    ]);
    await expect(canvas.getByText('Status: loading')).toBeVisible();
  },
};

// createCategory sends the draft on categories:create, then re-reads
// categories:list; it resolves with the provider ready and the created
// category listed last.
export const CreateReReads: Story = {
  render: renderWithWriter(CREATE_WRITE),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await pressOnceReady(canvasElement, CREATE_WRITE);

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(bridge.requests).toEqual([
      { channel: 'categories:list', request: undefined },
      { channel: 'rules:list', request: undefined },
      { channel: 'categories:create', request: DRAFT },
      { channel: 'categories:list', request: undefined },
    ]);
    await expect(canvas.getByText('Status: ready')).toBeVisible();
    await expect(listedNames(canvasElement)).toEqual([
      ...EXPECTED_NAMES,
      DRAFT.name,
    ]);
  },
};

// createCategory resolves only once the re-read has settled: while the re-read
// is pending, so is the write.
export const CreateWaitsForTheReRead: Story = {
  render: renderWithWriter(CREATE_WRITE),
  beforeEach: () => {
    bridge = installWithReRead(() => new Promise<never>(() => undefined));
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await pressOnceReady(canvasElement, CREATE_WRITE);

    await expect(await canvas.findByText('Write: pending')).toBeVisible();
    await pause(SETTLE_MS);

    await expect(
      bridge.requests.map((request) => request.channel),
      'the re-read asked for',
    ).toEqual([
      'categories:list',
      'rules:list',
      'categories:create',
      'categories:list',
    ]);
    await expect(canvas.getByText('Write: pending')).toBeVisible();
  },
};

// A rejected categories:create makes createCategory reject; the provider stays
// ready with the categories it had.
export const RejectedCreateRejects: Story = {
  render: renderWithWriter(CREATE_WRITE),
  beforeEach: () => {
    bridge = installFakeCategories(CATEGORIES, {
      failing: ['categories:create'],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await pressOnceReady(canvasElement, CREATE_WRITE);

    await expect(await canvas.findByText('Write: rejected')).toBeVisible();
    await expect(bridge.requests, 'the write sent').toContainEqual({
      channel: 'categories:create',
      request: DRAFT,
    });
    await expect(canvas.getByText('Status: ready')).toBeVisible();
    await expect(listedNames(canvasElement)).toEqual(EXPECTED_NAMES);
  },
};

// A rejected categories:create is followed by no re-read, and the categories on
// screen stay.
export const RejectedCreateDoesNotReRead: Story = {
  render: renderWithWriter(CREATE_WRITE),
  beforeEach: () => {
    bridge = installFakeCategories(CATEGORIES, {
      failing: ['categories:create'],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await pressOnceReady(canvasElement, CREATE_WRITE);

    await expect(await canvas.findByText('Write: rejected')).toBeVisible();
    await pause(SETTLE_MS);

    await expect(
      bridge.requests.map((request) => request.channel),
      'no read after the write',
    ).toEqual(['categories:list', 'rules:list', 'categories:create']);
    await expect(listedNames(canvasElement)).toEqual(EXPECTED_NAMES);
  },
};

// A re-read that rejects after a successful categories:create sets the
// provider failed, with no categories, as a failed first read does;
// createCategory still resolves.
export const FailedReReadSetsFailed: Story = {
  render: renderWithWriter(CREATE_WRITE),
  beforeEach: () => {
    bridge = installWithReRead(() => {
      throw new Error('the re-read fails');
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await pressOnceReady(canvasElement, CREATE_WRITE);

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(await canvas.findByText('Status: failed')).toBeVisible();
    await expect(listedNames(canvasElement)).toEqual([]);
    await expect(
      bridge.requests.map((request) => request.channel),
      'the write, then the re-read',
    ).toEqual([
      'categories:list',
      'rules:list',
      'categories:create',
      'categories:list',
    ]);
  },
};

// updateCategory sends the update on categories:update, then re-reads
// categories:list; it resolves with the provider ready and the category
// renamed in its place.
export const UpdateReReads: Story = {
  render: renderWithWriter(UPDATE_WRITE),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await pressOnceReady(canvasElement, UPDATE_WRITE);

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(bridge.requests).toEqual([
      { channel: 'categories:list', request: undefined },
      { channel: 'rules:list', request: undefined },
      { channel: 'categories:update', request: UPDATE },
      { channel: 'categories:list', request: undefined },
    ]);
    await expect(canvas.getByText('Status: ready')).toBeVisible();
    await expect(listedNames(canvasElement)).toEqual(UPDATED_NAMES);
  },
};

// updateCategory resolves only once the re-read has settled: while the re-read
// is pending, so is the write.
export const UpdateWaitsForTheReRead: Story = {
  render: renderWithWriter(UPDATE_WRITE),
  beforeEach: () => {
    bridge = installWithReRead(() => new Promise<never>(() => undefined));
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await pressOnceReady(canvasElement, UPDATE_WRITE);

    await expect(await canvas.findByText('Write: pending')).toBeVisible();
    await pause(SETTLE_MS);

    await expect(
      bridge.requests.map((request) => request.channel),
      'the re-read asked for',
    ).toEqual([
      'categories:list',
      'rules:list',
      'categories:update',
      'categories:list',
    ]);
    await expect(canvas.getByText('Write: pending')).toBeVisible();
  },
};

// A rejected categories:update makes updateCategory reject; the provider stays
// ready with the categories it had.
export const RejectedUpdateRejects: Story = {
  render: renderWithWriter(UPDATE_WRITE),
  beforeEach: () => {
    bridge = installFakeCategories(CATEGORIES, {
      failing: ['categories:update'],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await pressOnceReady(canvasElement, UPDATE_WRITE);

    await expect(await canvas.findByText('Write: rejected')).toBeVisible();
    await expect(bridge.requests, 'the write sent').toContainEqual({
      channel: 'categories:update',
      request: UPDATE,
    });
    await expect(canvas.getByText('Status: ready')).toBeVisible();
    await expect(listedNames(canvasElement)).toEqual(EXPECTED_NAMES);
  },
};

// A rejected categories:update is followed by no re-read, and the categories on
// screen stay.
export const RejectedUpdateDoesNotReRead: Story = {
  render: renderWithWriter(UPDATE_WRITE),
  beforeEach: () => {
    bridge = installFakeCategories(CATEGORIES, {
      failing: ['categories:update'],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await pressOnceReady(canvasElement, UPDATE_WRITE);

    await expect(await canvas.findByText('Write: rejected')).toBeVisible();
    await pause(SETTLE_MS);

    await expect(
      bridge.requests.map((request) => request.channel),
      'no read after the write',
    ).toEqual(['categories:list', 'rules:list', 'categories:update']);
    await expect(listedNames(canvasElement)).toEqual(EXPECTED_NAMES);
  },
};

// A re-read that rejects after a successful categories:update sets the
// provider failed, with no categories, as a failed first read does;
// updateCategory still resolves.
export const FailedReReadAfterUpdateSetsFailed: Story = {
  render: renderWithWriter(UPDATE_WRITE),
  beforeEach: () => {
    bridge = installWithReRead(() => {
      throw new Error('the re-read fails');
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await pressOnceReady(canvasElement, UPDATE_WRITE);

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(await canvas.findByText('Status: failed')).toBeVisible();
    await expect(listedNames(canvasElement)).toEqual([]);
    await expect(
      bridge.requests.map((request) => request.channel),
      'the write, then the re-read',
    ).toEqual([
      'categories:list',
      'rules:list',
      'categories:update',
      'categories:list',
    ]);
  },
};

// mergeCategory sends the merge on categories:merge, then re-reads rules:list
// and categories:list; it resolves with the provider ready and the merged
// category gone.
export const MergeReReads: Story = {
  render: renderWithWriter(MERGE_WRITE),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await pressOnceReady(canvasElement, MERGE_WRITE);

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(bridge.requests).toEqual([
      { channel: 'categories:list', request: undefined },
      { channel: 'rules:list', request: undefined },
      { channel: 'categories:merge', request: MERGE },
      { channel: 'rules:list', request: undefined },
      { channel: 'categories:list', request: undefined },
    ]);
    await expect(canvas.getByText('Status: ready')).toBeVisible();
    await expect(listedNames(canvasElement)).toEqual(MERGED_NAMES);
  },
};

// mergeCategory resolves only once the re-read of the categories has settled:
// while that re-read is pending, so is the write.
export const MergeWaitsForTheReRead: Story = {
  render: renderWithWriter(MERGE_WRITE),
  beforeEach: () => {
    bridge = installWithReRead(() => new Promise<never>(() => undefined));
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await pressOnceReady(canvasElement, MERGE_WRITE);

    await expect(await canvas.findByText('Write: pending')).toBeVisible();
    await pause(SETTLE_MS);

    await expect(
      bridge.requests.map((request) => request.channel),
      'the re-read asked for',
    ).toEqual([
      'categories:list',
      'rules:list',
      'categories:merge',
      'rules:list',
      'categories:list',
    ]);
    await expect(canvas.getByText('Write: pending')).toBeVisible();
  },
};

// A rejected categories:merge makes mergeCategory reject; the provider stays
// ready with the categories it had.
export const RejectedMergeRejects: Story = {
  render: renderWithWriter(MERGE_WRITE),
  beforeEach: () => {
    bridge = installFakeCategories(CATEGORIES, {
      failing: ['categories:merge'],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await pressOnceReady(canvasElement, MERGE_WRITE);

    await expect(await canvas.findByText('Write: rejected')).toBeVisible();
    await expect(bridge.requests, 'the write sent').toContainEqual({
      channel: 'categories:merge',
      request: MERGE,
    });
    await expect(canvas.getByText('Status: ready')).toBeVisible();
    await expect(listedNames(canvasElement)).toEqual(EXPECTED_NAMES);
  },
};

// A rejected categories:merge is followed by no re-read, and the categories on
// screen stay.
export const RejectedMergeDoesNotReRead: Story = {
  render: renderWithWriter(MERGE_WRITE),
  beforeEach: () => {
    bridge = installFakeCategories(CATEGORIES, {
      failing: ['categories:merge'],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await pressOnceReady(canvasElement, MERGE_WRITE);

    await expect(await canvas.findByText('Write: rejected')).toBeVisible();
    await pause(SETTLE_MS);

    await expect(
      bridge.requests.map((request) => request.channel),
      'no read after the write',
    ).toEqual(['categories:list', 'rules:list', 'categories:merge']);
    await expect(listedNames(canvasElement)).toEqual(EXPECTED_NAMES);
  },
};

// A re-read that rejects after a successful categories:merge sets the
// provider failed, with no categories, as a failed first read does;
// mergeCategory still resolves.
export const FailedReReadAfterMergeSetsFailed: Story = {
  render: renderWithWriter(MERGE_WRITE),
  beforeEach: () => {
    bridge = installWithReRead(() => {
      throw new Error('the re-read fails');
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await pressOnceReady(canvasElement, MERGE_WRITE);

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(await canvas.findByText('Status: failed')).toBeVisible();
    await expect(listedNames(canvasElement)).toEqual([]);
    await expect(
      bridge.requests.map((request) => request.channel),
      'the write, then the re-read',
    ).toEqual([
      'categories:list',
      'rules:list',
      'categories:merge',
      'rules:list',
      'categories:list',
    ]);
  },
};

// After a merge the moved rule names the replacement at once; the other rule
// keeps its category.
export const MergedRulesNameTheReplacement: Story = {
  render: ReadersAndMergeWriter,
  beforeEach: () => {
    bridge = installFakeCategories(CATEGORIES, { rules: RULES });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Rules: ready')).toBeVisible();
    await expect(await canvas.findByText('Status: ready')).toBeVisible();
    await expect(listedRules(canvasElement), 'before the merge').toEqual([
      'Invented Payroll: Invented Wages',
      'Invented Mint: Invented Coins',
    ]);
    await pressOnceReady(canvasElement, MERGE_WRITE);

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(listedRules(canvasElement), 'after the merge').toEqual([
      'Invented Payroll: Invented Books',
      'Invented Mint: Invented Coins',
    ]);
    await expect(canvas.getByText('Rules: ready')).toBeVisible();
  },
};

// After a merge categories:list is asked for only once the re-read of the
// rules has settled: while the story holds that answer, rules:list is the last
// request.
export const MergeReReadsTheRulesFirst: Story = {
  render: ReadersAndMergeWriter,
  beforeEach: () => {
    rulesHold = holdAnswer();
    bridge = installWithReRead(mergedCategories, () =>
      rulesHold.released.then(() => []),
    );
  },
  play: async ({ canvasElement }) => {
    await pressOnceReady(canvasElement, MERGE_WRITE);

    await waitForReReadOf('rules:list');
    await expect(channelsAsked(), 'while the rules are held').toEqual([
      'categories:list',
      'rules:list',
      'categories:merge',
      'rules:list',
    ]);

    rulesHold.release();

    await waitForReReadOf('categories:list');
    await expect(channelsAsked(), 'once the rules have settled').toEqual([
      'categories:list',
      'rules:list',
      'categories:merge',
      'rules:list',
      'categories:list',
    ]);
  },
};

// mergeCategory resolves only once both re-reads have settled: the story
// releases the rules, then the categories, and the merge resolves after both.
export const MergeWaitsForBothReReads: Story = {
  render: function ReaderAndRecordingWriter() {
    return (
      <CategoriesProvider>
        <CategoriesReader />
        <CategoriesWriter
          write={{
            label: MERGE_BUTTON,
            send: async (state) => {
              await MERGE_WRITE.send(state);
              events.push('the merge resolved');
            },
          }}
        />
      </CategoriesProvider>
    );
  },
  beforeEach: () => {
    events = [];
    rulesHold = holdAnswer();
    categoriesHold = holdAnswer();
    bridge = installWithReRead(
      () => categoriesHold.released.then(mergedCategories),
      () => rulesHold.released.then(() => []),
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await pressOnceReady(canvasElement, MERGE_WRITE);

    await waitForReReadOf('rules:list');
    events.push('the rules answered');
    rulesHold.release();

    await waitForReReadOf('categories:list');
    events.push('the categories answered');
    categoriesHold.release();

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(events, 'the merge resolved last').toEqual([
      'the rules answered',
      'the categories answered',
      'the merge resolved',
    ]);
  },
};

// A re-read of the rules that rejects after a merge leaves only the rules
// failed: the categories are re-read all the same and stay ready, without the
// merged one, and mergeCategory still resolves.
export const FailedRulesReReadAfterMerge: Story = {
  render: ReadersAndMergeWriter,
  beforeEach: () => {
    bridge = installWithReRead(mergedCategories, () => {
      throw new Error('the re-read of the rules fails');
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await pressOnceReady(canvasElement, MERGE_WRITE);

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(await canvas.findByText('Rules: failed')).toBeVisible();
    await expect(canvas.getByText('Status: ready')).toBeVisible();
    await expect(listedNames(canvasElement)).toEqual(MERGED_NAMES);
    await expect(
      channelsAsked(),
      'the categories after the failed rules',
    ).toEqual([
      'categories:list',
      'rules:list',
      'categories:merge',
      'rules:list',
      'categories:list',
    ]);
  },
};

// createCategory, updateCategory and mergeCategory are the same functions
// before and after a write that changed the list.
export const FunctionsKeptWhenTheListChanges: Story = {
  render: ReaderWriterAndKeeper,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Status: ready')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: KEEP }));
    await pressOnceReady(canvasElement, UPDATE_WRITE);

    await expect(await canvas.findByText('Write: resolved')).toBeVisible();
    await expect(listedNames(canvasElement), 'the list changed').toEqual(
      UPDATED_NAMES,
    );
    await expect(functionLines(canvasElement)).toEqual(ALL_THE_SAME);
  },
};

// They are the same functions after a failed re-read too.
export const FunctionsKeptAfterAFailedReRead: Story = {
  render: ReaderWriterAndKeeper,
  beforeEach: () => {
    bridge = installWithReRead(() => {
      throw new Error('the re-read fails');
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Status: ready')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: KEEP }));
    await pressOnceReady(canvasElement, UPDATE_WRITE);

    await expect(await canvas.findByText('Status: failed')).toBeVisible();
    await expect(functionLines(canvasElement)).toEqual(ALL_THE_SAME);
  },
};
