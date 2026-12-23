import { useState } from 'react';

// One opening of a dialog. Its identity tells two openings for one id apart.
type Opening = { id: string };

// What a dialog is open for: the id of what it shows, '' for a new one, and
// null while it is closed. open() for the id it is already open for keeps that
// opening. close() closes the opening of the render that handed it out, and
// does nothing once another one is open: a write that finishes late leaves a
// later dialog alone.
export function useDialog(): {
  openFor: string | null;
  open: (id: string) => void;
  close: () => void;
} {
  const [opening, setOpening] = useState<Opening | null>(null);

  return {
    openFor: opening?.id ?? null,
    open: (id) => {
      setOpening((current) => (current?.id === id ? current : { id }));
    },
    close: () => {
      setOpening((current) => (current === opening ? null : current));
    },
  };
}
