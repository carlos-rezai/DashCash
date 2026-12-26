import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

// The app-wide snackbar stack. The store imports nothing from the Layers
// (design log D6), so SnackbarItem is its own type: the part of SnackbarHost's
// items the store keeps, plus the key that makes a notify replace.
type SnackbarItem = {
  id: string;
  // A notify with a key equal to one shown replaces that snackbar.
  key?: string;
  tone: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message?: string;
  loading?: boolean;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  // The action dismisses the item unless this is false.
  dismissOnAction?: boolean;
  // Milliseconds after which the item goes by itself; without it, it stays.
  autoHide?: number;
};

type SnackbarsStore = {
  // The stack, oldest first.
  items: SnackbarItem[];
  // Adds a snackbar and returns its id.
  notify: (item: Omit<SnackbarItem, 'id'>) => string;
  dismiss: (id: string) => void;
  dismissKey: (key: string) => void;
};

const SnackbarsContext = createContext<SnackbarsStore | null>(null);

// Runs `run` once after the delay and returns what stops it.
type StartTimer = (run: () => void, delay: number) => () => void;

const startBrowserTimer: StartTimer = (run, delay) => {
  const timer = window.setTimeout(run, delay);
  return () => {
    window.clearTimeout(timer);
  };
};

// The timer of one snackbar, running for as long as this is mounted: it is
// stopped when the snackbar goes and when the provider does.
function AutoHide({
  id,
  delay,
  startTimer,
  dismiss,
}: {
  id: string;
  delay: number;
  startTimer: StartTimer;
  dismiss: (id: string) => void;
}) {
  useEffect(
    () =>
      startTimer(() => {
        dismiss(id);
      }, delay),
    [id, delay, startTimer, dismiss],
  );
  return null;
}

// The provider shows nothing but its children; AppSnackbars renders the host.
export function SnackbarsProvider({
  children,
  startTimer = startBrowserTimer,
}: {
  children: ReactNode;
  // Injected by a story, so that it never waits for a time to pass.
  startTimer?: StartTimer;
}) {
  const [items, setItems] = useState<SnackbarItem[]>([]);
  // Ids come from a counter, never a clock or a random number.
  const counter = useRef(0);

  const notify = useCallback((item: Omit<SnackbarItem, 'id'>): string => {
    counter.current += 1;
    const id = `snackbar-${String(counter.current)}`;
    setItems((shown) => [
      ...shown.filter(
        // An empty key is no key, as in store.js: it replaces nothing.
        (other) => !item.key || other.key !== item.key,
      ),
      { ...item, id },
    ]);
    return id;
  }, []);

  const dismiss = useCallback((id: string) => {
    setItems((shown) => shown.filter((item) => item.id !== id));
  }, []);

  const dismissKey = useCallback((key: string) => {
    // An empty key is no key: it matches nothing.
    setItems((shown) => shown.filter((item) => !key || item.key !== key));
  }, []);

  const store = useMemo(
    () => ({ items, notify, dismiss, dismissKey }),
    [items, notify, dismiss, dismissKey],
  );

  return (
    <SnackbarsContext.Provider value={store}>
      {children}
      {items.map((item) =>
        // 0 is no time either, as in store.js.
        item.autoHide ? (
          <AutoHide
            key={item.id}
            id={item.id}
            delay={item.autoHide}
            startTimer={startTimer}
            dismiss={dismiss}
          />
        ) : null,
      )}
    </SnackbarsContext.Provider>
  );
}

// The store of the nearest SnackbarsProvider.
export function useSnackbars(): SnackbarsStore {
  const store = useContext(SnackbarsContext);
  if (store === null) {
    throw new Error('useSnackbars must be used inside a SnackbarsProvider');
  }
  return store;
}
