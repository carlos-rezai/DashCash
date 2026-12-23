import { useState } from 'react';

// What a dialog is open for: the id of what it shows, '' for a new one, and
// null while it is closed. close() closes whatever is open.
export function useDialog(): {
  openFor: string | null;
  open: (id: string) => void;
  close: () => void;
} {
  const [openFor, setOpenFor] = useState<string | null>(null);

  return {
    openFor,
    open: (id) => {
      setOpenFor(id);
    },
    close: () => {
      setOpenFor(null);
    },
  };
}
