import {
  MAX_IMPORT_BYTES,
  type ColumnMapping,
  type ImportPreview,
} from '@dashcash/contract';
import { useState } from 'react';
import { useSnackbars } from '../../../hooks/useSnackbars/useSnackbars.tsx';
import { useToday } from '../../../hooks/useToday/useToday.ts';
import { formatIsoDay } from '../../../utils/formatIsoDay/formatIsoDay.ts';
import { previewImport } from '../api/previewImport/previewImport.ts';

// A chosen file. Its bytes are read once, so a later change sends the same ones.
type ChosenFile = {
  name: string;
  size: number;
  content: Promise<Uint8Array>;
};

// What the user chose. Every change makes a new one.
type Choice = {
  // null: the account the hook starts with.
  accountId: string | null;
  // null: the user chose no Column mapping.
  mapping: ColumnMapping | null;
  file: ChosenFile | null;
};

// The choice last answered, with its answer.
type Answered = { choice: Choice; preview: ImportPreview };

const NOTHING_CHOSEN: Choice = { accountId: null, mapping: null, file: null };

// The one key of the import's error: a newer error replaces the one shown.
const ERROR_KEY = 'import-error';

// For a file that is no CSV, by its name or by main's answer.
const NOT_CSV_MESSAGE =
  "This isn't a CSV export. Download the CSV from your bank's online banking and try again.";
// Names MAX_IMPORT_BYTES of the Contract in words.
const TOO_LARGE_MESSAGE =
  'This file is larger than 5 MB, the limit for an import.';

async function readBytes(file: File): Promise<Uint8Array> {
  return new Uint8Array(await file.arrayBuffer());
}

// The import of one file into the target account. A chosen file is read and asked
// about, and another account or Column mapping asks about it again. The account
// and the mapping show what was chosen at once; the file and its preview change
// together once the answer has arrived, and the import's error goes. A refused
// file is not chosen. A refused file, the answer null and any failure leave the
// file and the preview shown as they were and show that error.
export function useImportPreview(startAccountId: string): {
  accountId: string;
  file: Pick<ChosenFile, 'name' | 'size'> | null;
  // The one chosen, else the answer's.
  mapping: ColumnMapping | null;
  preview: ImportPreview | null;
  // Whether the preview is the answer to what was chosen last.
  isCurrent: boolean;
  chooseFile: (file: File) => void;
  chooseAccount: (accountId: string) => void;
  chooseMapping: (mapping: ColumnMapping) => void;
  removeFile: () => void;
  startAgain: () => void;
} {
  const today = useToday();
  const { notify, dismissKey } = useSnackbars();
  const [choice, setChoice] = useState(NOTHING_CHOSEN);
  const [answered, setAnswered] = useState<Answered | null>(null);

  // Without a message the title stands alone: the reason is not known.
  const showError = (name: string, message?: string): void => {
    notify({
      key: ERROR_KEY,
      tone: 'error',
      title: `Couldn't read ${name}`,
      message,
    });
  };

  const askAbout = async (asked: Choice, file: ChosenFile): Promise<void> => {
    const preview = await previewImport({
      accountId: asked.accountId ?? startAccountId,
      file: { name: file.name, content: await file.content },
      mapping: asked.mapping,
      keptDuplicates: [],
      today: formatIsoDay(today),
    });
    if (preview === null) {
      showError(file.name, NOT_CSV_MESSAGE);
      return;
    }
    dismissKey(ERROR_KEY);
    setAnswered({ choice: asked, preview });
  };

  // Takes the new choice and, with a file, asks about it.
  const choose = (next: Choice): void => {
    setChoice(next);
    const { file } = next;
    if (file !== null) {
      askAbout(next, file).catch(() => {
        showError(file.name);
      });
    }
  };

  const chooseFile = (file: File): void => {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      showError(file.name, NOT_CSV_MESSAGE);
      return;
    }
    // Before the file is read, so that a large one never is.
    if (file.size > MAX_IMPORT_BYTES) {
      showError(file.name, TOO_LARGE_MESSAGE);
      return;
    }
    const { name, size } = file;
    choose({
      ...choice,
      mapping: null,
      file: { name, size, content: readBytes(file) },
    });
  };

  // Without a file and so without its preview and the mapping chosen for it.
  const drop = (accountId: string | null): void => {
    setChoice({ ...NOTHING_CHOSEN, accountId });
    setAnswered(null);
  };

  return {
    accountId: choice.accountId ?? startAccountId,
    file: answered?.choice.file ?? null,
    mapping: choice.mapping ?? answered?.preview.mapping ?? null,
    preview: answered?.preview ?? null,
    isCurrent: answered?.choice === choice,
    chooseFile,
    chooseAccount: (accountId) => {
      choose({ ...choice, accountId });
    },
    chooseMapping: (mapping) => {
      choose({ ...choice, mapping });
    },
    removeFile: () => {
      drop(choice.accountId);
    },
    startAgain: () => {
      drop(null);
    },
  };
}
