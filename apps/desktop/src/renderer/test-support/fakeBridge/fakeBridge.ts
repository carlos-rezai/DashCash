import type { Channel, ChannelMap, DashCashBridge } from '@dashcash/contract';

// The story's answer to one Channel: it takes the request and returns the
// response, or a promise of it. A promise that never settles keeps the
// request pending; a throw makes the call reject.
type Handler<C extends Channel> = (
  request: ChannelMap[C]['request'],
) => ChannelMap[C]['response'] | Promise<ChannelMap[C]['response']>;

export type FakeBridgeHandlers = { [C in Channel]?: Handler<C> };

// Both win over a handler for the same Channel, and failing wins over
// pending.
export type FakeBridgeOptions = {
  // Channels whose requests stay pending until release is called for them.
  pending?: Channel[];
  // Channels whose request rejects.
  failing?: Channel[];
};

export type FakeBridge = {
  // Every request that came, in order.
  readonly requests: { channel: string; request: unknown }[];
  // Has the handler answer the requests that wait on the pending Channel, and
  // every later request on it at once.
  release(channel: Channel): void;
};

// Puts a Bridge on window.dashcash that answers from the handlers and the
// options. Each install replaces the previous one.
export function installFakeBridge(
  handlers: FakeBridgeHandlers,
  options: FakeBridgeOptions = {},
): FakeBridge {
  const { pending = [], failing = [] } = options;
  const requests: { channel: string; request: unknown }[] = [];
  // Each Channel that is still pending, with what lets its waiting requests go.
  const held = new Map<string, (() => void)[]>(
    pending.map((channel) => [channel, []]),
  );
  // At run time any name reaches invoke, so the handlers are read by name.
  const byName = handlers as Record<
    string,
    ((request: unknown) => unknown) | undefined
  >;

  const bridge: DashCashBridge = {
    invoke: async (channel, request) => {
      requests.push({ channel, request });
      if (failing.includes(channel)) {
        throw new Error(`the Channel ${channel} fails`);
      }
      const waiting = held.get(channel);
      if (waiting !== undefined) {
        await new Promise<void>((resolve) => {
          waiting.push(resolve);
        });
      }
      const handler = byName[channel];
      if (handler === undefined) {
        throw new Error(`no handler for the Channel ${channel}`);
      }
      return (await handler(request)) as never;
    },
  };
  Object.defineProperty(window, 'dashcash', {
    value: bridge,
    configurable: true,
    writable: true,
  });
  return {
    requests,
    release: (channel) => {
      const waiting = held.get(channel) ?? [];
      held.delete(channel);
      for (const answer of waiting) {
        answer();
      }
    },
  };
}
