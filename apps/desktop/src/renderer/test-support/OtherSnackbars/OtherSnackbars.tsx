import { useSnackbars } from '../../hooks/useSnackbars/useSnackbars.tsx';

export const SHOW_OTHERS = 'Show the other snackbars';
export const OTHER_TITLE = 'Invented notice';
export const OTHER_KEYED_TITLE = 'Invented warning';
export const EARLIER_TITLE = 'Invented earlier error';
const OTHER_KEY = 'invented-other';

// A button that shows three other invented snackbars beside the one a story is
// about: one without a key, one under a key of its own, and an earlier error
// under the given key.
export function OtherSnackbars({ earlierKey }: { earlierKey: string }) {
  const { notify } = useSnackbars();
  return (
    <button
      type="button"
      onClick={() => {
        notify({ tone: 'info', title: OTHER_TITLE });
        notify({ key: OTHER_KEY, tone: 'warning', title: OTHER_KEYED_TITLE });
        notify({ key: earlierKey, tone: 'error', title: EARLIER_TITLE });
      }}
    >
      {SHOW_OTHERS}
    </button>
  );
}
