import { MAX_IMPORT_BYTES, type ImportPreview } from '@dashcash/contract';
import { useState } from 'react';
import { useSnackbars } from '../../../hooks/useSnackbars/useSnackbars.tsx';
import { useToday } from '../../../hooks/useToday/useToday.ts';
import { formatIsoDay } from '../../../utils/formatIsoDay/formatIsoDay.ts';
import { previewImport } from '../api/previewImport/previewImport.ts';

// The file last answered, with its answer.
type Answered = {
  file: { name: string; size: number };
  preview: ImportPreview;
};

// The one key of the import's error: a newer error replaces the one shown.
const ERROR_KEY = 'import-error';

// For a file that is no CSV, by its name or by main's answer.
const NOT_CSV_MESSAGE =
  "This isn't a CSV export. Download the CSV from your bank's online banking and try again.";
// Names MAX_IMPORT_BYTES of the Contract in words.
const TOO_LARGE_MESSAGE =
  'This file is larger than 5 MB, the limit for an import.';

// The import of one file into the target account: a chosen file is read and
// asked about. The file and its preview change together once the answer has
// arrived, and the import's error goes. A refused file, the answer null and any
// failure leave both as they were and show that error.
export function useImportPreview(startAccountId: string): {
  accountId: string;
  file: Answered['file'] | null;
  preview: ImportPreview | null;
  chooseFile: (file: File) => void;
} {
  const today = useToday();
  const { notify, dismissKey } = useSnackbars();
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

  const askFor = async (file: File): Promise<void> => {
    const content = new Uint8Array(await file.arrayBuffer());
    const preview = await previewImport({
      accountId: startAccountId,
      file: { name: file.name, content },
      mapping: null,
      keptDuplicates: [],
      today: formatIsoDay(today),
    });
    if (preview === null) {
      showError(file.name, NOT_CSV_MESSAGE);
      return;
    }
    dismissKey(ERROR_KEY);
    setAnswered({ file: { name: file.name, size: file.size }, preview });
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
    askFor(file).catch(() => {
      showError(file.name);
    });
  };

  return {
    accountId: startAccountId,
    file: answered?.file ?? null,
    preview: answered?.preview ?? null,
    chooseFile,
  };
}
