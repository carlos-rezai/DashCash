import type { ImportPreview } from '@dashcash/contract';
import { useState } from 'react';
import { useToday } from '../../../hooks/useToday/useToday.ts';
import { formatIsoDay } from '../../../utils/formatIsoDay/formatIsoDay.ts';
import { previewImport } from '../api/previewImport/previewImport.ts';

// The file last answered, with its answer.
type Answered = {
  file: { name: string; size: number };
  preview: ImportPreview;
};

// The import of one file into the target account: a chosen file is read and
// asked about. The file and its preview change together once the answer has
// arrived; a refused file, the answer null and any failure leave both as they
// were.
export function useImportPreview(startAccountId: string): {
  accountId: string;
  file: Answered['file'] | null;
  preview: ImportPreview | null;
  chooseFile: (file: File) => void;
} {
  const today = useToday();
  const [answered, setAnswered] = useState<Answered | null>(null);

  const askFor = async (file: File): Promise<void> => {
    const content = new Uint8Array(await file.arrayBuffer());
    const preview = await previewImport({
      accountId: startAccountId,
      file: { name: file.name, content },
      mapping: null,
      keptDuplicates: [],
      today: formatIsoDay(today),
    });
    if (preview !== null) {
      setAnswered({ file: { name: file.name, size: file.size }, preview });
    }
  };

  const chooseFile = (file: File): void => {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      return;
    }
    askFor(file).catch(() => {
      // What is shown stays.
    });
  };

  return {
    accountId: startAccountId,
    file: answered?.file ?? null,
    preview: answered?.preview ?? null,
    chooseFile,
  };
}
