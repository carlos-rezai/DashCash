import type { AppInfo, DashCashBridge } from '@dashcash/contract';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { installFakeBridge } from './fakeBridge.ts';

// The proof of the Fake bridge: it renders nothing, and its Play functions
// install it and send requests through window.dashcash, as the Renderer does.

// Invented answers of the app:info Channel.
const INFO: AppInfo = { version: '9.8.7' };
const OTHER_INFO: AppInfo = { version: '1.2.3' };

// The Bridge the Fake bridge put on the page.
function bridge(): DashCashBridge {
  return (window as unknown as { dashcash: DashCashBridge }).dashcash;
}

// The same Bridge seen at run time, where any name reaches invoke, so the
// order story also sends invented Channels and requests through it.
function untypedBridge(): {
  invoke(channel: string, request: unknown): Promise<unknown>;
} {
  return bridge();
}

// Whether a call has settled once the page has had time to answer it.
async function settles(call: Promise<unknown>): Promise<boolean> {
  const settled = call.then(
    () => true,
    () => true,
  );
  const pending = new Promise<boolean>((resolve) => {
    setTimeout(() => {
      resolve(false);
    }, 50);
  });
  return Promise.race([settled, pending]);
}

const meta = {
  title: 'Test support/fakeBridge',
  render: () => <div />,
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const AnswersWithAValue: Story = {
  play: async () => {
    installFakeBridge({ 'app:info': () => INFO });

    await expect(bridge().invoke('app:info', undefined)).resolves.toEqual(INFO);
  },
};

export const AnswersWithAPromise: Story = {
  play: async () => {
    let answer: (info: AppInfo) => void = () => undefined;
    const later = new Promise<AppInfo>((resolve) => {
      answer = resolve;
    });
    installFakeBridge({ 'app:info': () => later });

    const call = bridge().invoke('app:info', undefined);
    await expect(await settles(call)).toBe(false);

    answer(INFO);
    await expect(call).resolves.toEqual(INFO);
  },
};

export const KeepsARequestPending: Story = {
  play: async () => {
    installFakeBridge({
      'app:info': () => new Promise<AppInfo>(() => undefined),
    });

    const call = bridge().invoke('app:info', undefined);

    await expect(await settles(call)).toBe(false);
  },
};

export const RejectsWhenTheHandlerThrows: Story = {
  play: async () => {
    installFakeBridge({
      'app:info': () => {
        throw new Error('invented handler failure');
      },
    });

    await expect(bridge().invoke('app:info', undefined)).rejects.toThrow(
      'invented handler failure',
    );
  },
};

export const RejectsAChannelWithoutAHandler: Story = {
  play: async () => {
    installFakeBridge({});

    await expect(bridge().invoke('app:info', undefined)).rejects.toThrow(
      'app:info',
    );
  },
};

export const RecordsTheRequestsInOrder: Story = {
  play: async () => {
    const fake = installFakeBridge({ 'app:info': () => INFO });

    await Promise.allSettled([
      untypedBridge().invoke('story:first', { step: 1 }),
      bridge().invoke('app:info', undefined),
      untypedBridge().invoke('story:third', { step: 3 }),
    ]);

    await expect(fake.requests).toEqual([
      { channel: 'story:first', request: { step: 1 } },
      { channel: 'app:info', request: undefined },
      { channel: 'story:third', request: { step: 3 } },
    ]);
  },
};

// The Channel has a handler that would answer: without one the call rejects
// anyway, and the story would not show that the option wins.
export const KeepsAPendingChannelPendingDespiteItsHandler: Story = {
  play: async () => {
    const fake = installFakeBridge(
      { 'app:info': () => INFO, 'accounts:list': () => [] },
      { pending: ['app:info'] },
    );

    const call = bridge().invoke('app:info', undefined);

    await expect(await settles(call)).toBe(false);
    await expect(bridge().invoke('accounts:list', undefined)).resolves.toEqual(
      [],
    );
    await expect(fake.requests).toEqual([
      { channel: 'app:info', request: undefined },
      { channel: 'accounts:list', request: undefined },
    ]);
  },
};

export const AnswersTheWaitingRequestsOnceReleased: Story = {
  play: async () => {
    const fake = installFakeBridge(
      { 'app:info': () => INFO },
      { pending: ['app:info'] },
    );

    const first = bridge().invoke('app:info', undefined);
    const second = bridge().invoke('app:info', undefined);
    await expect(await settles(first)).toBe(false);

    fake.release('app:info');

    await expect(await settles(first)).toBe(true);
    await expect(await settles(second)).toBe(true);
    await expect(first).resolves.toEqual(INFO);
    await expect(second).resolves.toEqual(INFO);
  },
};

export const KeepsAnotherPendingChannelWaiting: Story = {
  play: async () => {
    const fake = installFakeBridge(
      { 'app:info': () => INFO, 'accounts:list': () => [] },
      { pending: ['app:info', 'accounts:list'] },
    );

    const other = bridge().invoke('accounts:list', undefined);

    fake.release('app:info');

    await expect(await settles(other)).toBe(false);
  },
};

export const AnswersALaterRequestOnAReleasedChannel: Story = {
  play: async () => {
    const fake = installFakeBridge(
      { 'app:info': () => INFO },
      { pending: ['app:info'] },
    );
    fake.release('app:info');

    const call = bridge().invoke('app:info', undefined);

    await expect(await settles(call)).toBe(true);
    await expect(call).resolves.toEqual(INFO);
  },
};

export const RejectsAFailingChannelDespiteItsHandler: Story = {
  play: async () => {
    const fake = installFakeBridge(
      { 'app:info': () => INFO, 'accounts:list': () => [] },
      { failing: ['app:info'] },
    );

    await expect(bridge().invoke('app:info', undefined)).rejects.toThrow();
    await expect(bridge().invoke('accounts:list', undefined)).resolves.toEqual(
      [],
    );
    await expect(fake.requests).toEqual([
      { channel: 'app:info', request: undefined },
      { channel: 'accounts:list', request: undefined },
    ]);
  },
};

// The wait comes before the rejection: a call that stayed pending would
// otherwise hold the story until its time limit.
export const RejectsAFailingChannelThatIsAlsoPending: Story = {
  play: async () => {
    const fake = installFakeBridge(
      { 'app:info': () => INFO },
      { pending: ['app:info'], failing: ['app:info'] },
    );

    const call = bridge().invoke('app:info', undefined);

    await expect(await settles(call)).toBe(true);
    await expect(call).rejects.toThrow();
    await expect(fake.requests).toEqual([
      { channel: 'app:info', request: undefined },
    ]);
  },
};

export const ASecondInstallReplacesTheFirst: Story = {
  play: async () => {
    const first = installFakeBridge({ 'app:info': () => INFO });
    const second = installFakeBridge({ 'app:info': () => OTHER_INFO });

    await expect(bridge().invoke('app:info', undefined)).resolves.toEqual(
      OTHER_INFO,
    );
    await expect(first.requests).toEqual([]);
    await expect(second.requests).toEqual([
      { channel: 'app:info', request: undefined },
    ]);
  },
};
