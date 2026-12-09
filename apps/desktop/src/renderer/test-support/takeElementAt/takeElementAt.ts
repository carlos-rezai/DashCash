// The item at an index of a list a story has found, such as the buttons of a
// nav. Throws, naming the index, when the list holds no item there, so a story
// fails at the missing element instead of passing `undefined` on.
export function takeElementAt<T>(items: readonly T[], index: number): T {
  const item = items[index];
  if (item === undefined) {
    throw new Error(
      `No element at index ${String(index)} of ${String(items.length)}`,
    );
  }
  return item;
}
