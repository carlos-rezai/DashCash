import { useRef } from 'react';
import { useSnackbars } from '../useSnackbars/useSnackbars.tsx';

// Settles the writes of one form, one at a time: while a write is pending, a
// call does nothing and does not call its send. A success dismisses the write's
// error and goes on, also when the component that sent the write has left the
// screen by then; a rejection shows the error.
export function useSettleWrite(): (
  send: () => Promise<unknown>,
  error: { key: string; title: string },
  onSuccess: () => void,
) => void {
  const { notify, dismissKey } = useSnackbars();
  const pending = useRef(false);

  return (send, error, onSuccess) => {
    if (pending.current) {
      return;
    }
    const write = send();
    pending.current = true;
    write.then(
      () => {
        pending.current = false;
        dismissKey(error.key);
        onSuccess();
      },
      () => {
        pending.current = false;
        notify({ ...error, tone: 'error' });
      },
    );
  };
}
