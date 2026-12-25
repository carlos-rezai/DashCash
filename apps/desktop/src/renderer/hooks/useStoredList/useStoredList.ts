import { useCallback, useEffect, useState } from 'react';

type StoredList<Item> = {
  status: 'loading' | 'ready' | 'failed';
  items: Item[];
};

// A stored list, read at mount and again on demand: loading until the first read
// settles, then ready with the items, or failed with none. A re-read keeps the
// list until it settles. reRead never rejects. The caller passes a read that
// keeps its identity, as a module's function does.
export function useStoredList<Item>(
  read: () => Promise<Item[]>,
): StoredList<Item> & { reRead: () => Promise<void> } {
  const [list, setList] = useState<StoredList<Item>>({
    status: 'loading',
    items: [],
  });

  const reRead = useCallback(async (): Promise<void> => {
    await read().then(
      (items) => {
        setList({ status: 'ready', items });
      },
      () => {
        setList({ status: 'failed', items: [] });
      },
    );
  }, [read]);

  useEffect(() => {
    void reRead();
  }, [reRead]);

  return { ...list, reRead };
}
