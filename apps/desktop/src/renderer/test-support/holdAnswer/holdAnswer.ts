export type Hold = { released: Promise<void>; release: () => void };

// Keeps an answer of the Fake bridge back until the story releases it.
export function holdAnswer(): Hold {
  let release: () => void = () => undefined;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { released, release };
}
