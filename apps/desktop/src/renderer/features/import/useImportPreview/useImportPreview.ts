import {
  MAX_IMPORT_BYTES,
  type ColumnMapping,
  type ImportCommit,
  type ImportPreview,
  type ImportRequest,
} from '@dashcash/contract';
import { useEffect, useRef, useState } from 'react';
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

// What the user chose. Every change makes a new one; going back takes the one
// last answered again.
type Choice = {
  // null: the account the hook starts with.
  accountId: string | null;
  // null: the user chose no Column mapping.
  mapping: ColumnMapping | null;
  file: ChosenFile | null;
  // The places of the Duplicates to import anyway. null: none chosen since the
  // file was; none are sent, and until its answer those of the last one show.
  keptDuplicates: readonly number[] | null;
};

// The choice last answered, with the request sent for it and its answer.
type Answered = {
  choice: Choice;
  request: ImportRequest;
  preview: ImportPreview;
};

const NOTHING_CHOSEN: Choice = {
  accountId: null,
  mapping: null,
  file: null,
  keptDuplicates: null,
};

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

// Which rows are suspected as Duplicates depends on these three, so a place of
// one choice names the same row in the other only when all of them are the same.
function hasSameDuplicates(first: Choice, second: Choice): boolean {
  return (
    first.file === second.file &&
    first.accountId === second.accountId &&
    first.mapping === second.mapping
  );
}

// The import of one file into the target account. A chosen file is read and asked
// about, and another account, Column mapping or choice of Duplicates asks about it
// again. The account, the mapping and the Kept duplicates show what was chosen at
// once; the file and its preview change together once the answer has arrived, and
// the import's error goes. Another account or mapping keeps no Duplicate; another
// file does so with its answer, and until then the Kept duplicates are those of
// the preview shown. Only the newest choice counts: an answer or failure for an
// older, removed or restarted one changes nothing and shows nothing, and neither
// does one that arrives after the hook has unmounted. A refused file, the answer
// null and any failure show the import's error and go back to the choice last
// answered, so the file, account, mapping and Kept duplicates are those of the
// preview shown. Without an answer, only the account stays.
export function useImportPreview(startAccountId: string): {
  accountId: string;
  file: Pick<ChosenFile, 'name' | 'size'> | null;
  // The one chosen, else the answer's.
  mapping: ColumnMapping | null;
  preview: ImportPreview | null;
  // What stores the Import the preview shows: the request behind it, with the
  // Column mapping of the answer.
  importCommit: ImportCommit | null;
  // Whether the preview is the answer to what was chosen last.
  isCurrent: boolean;
  // The places of the Duplicates to import anyway, as chosen.
  keptDuplicates: readonly number[];
  chooseFile: (file: File) => void;
  chooseAccount: (accountId: string) => void;
  chooseMapping: (mapping: ColumnMapping) => void;
  // Takes the whole new choice. Does nothing while the preview shown is not that
  // of the chosen file, account and mapping.
  chooseDuplicates: (places: readonly number[]) => void;
  removeFile: () => void;
  startAgain: () => void;
} {
  const today = useToday();
  const { notify, dismissKey } = useSnackbars();
  const [choice, setChoice] = useState(NOTHING_CHOSEN);
  const [answered, setAnswered] = useState<Answered | null>(null);
  // The newest choice and the one last answered as they are now, for an answer
  // or failure that arrives in a later render than its request was made in.
  const newestChoice = useRef(NOTHING_CHOSEN);
  const answeredChoice = useRef<Choice | null>(null);
  const isMounted = useRef(true);

  // Set again on every setup: React may run an effect's cleanup and then the
  // effect again while the hook stays mounted.
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Whether an answer or failure for this choice still counts.
  const isAwaited = (asked: Choice): boolean =>
    isMounted.current && newestChoice.current === asked;

  const takeChoice = (next: Choice): void => {
    newestChoice.current = next;
    setChoice(next);
  };

  const takeAnswer = (next: Answered | null): void => {
    answeredChoice.current = next?.choice ?? null;
    setAnswered(next);
  };

  // Shows the import's error and goes back to the choice last answered, so a
  // request still on its way is then an old one. Without a message the title
  // stands alone: the reason is not known.
  const goBack = (name: string, message?: string): void => {
    notify({
      key: ERROR_KEY,
      tone: 'error',
      title: `Couldn't read ${name}`,
      message,
    });
    takeChoice(
      answeredChoice.current ?? {
        ...NOTHING_CHOSEN,
        accountId: newestChoice.current.accountId,
      },
    );
  };

  const askAbout = async (asked: Choice, file: ChosenFile): Promise<void> => {
    const request: ImportRequest = {
      accountId: asked.accountId ?? startAccountId,
      file: { name: file.name, content: await file.content },
      mapping: asked.mapping,
      keptDuplicates: [...(asked.keptDuplicates ?? [])],
      today: formatIsoDay(today),
    };
    const preview = await previewImport(request);
    // The answer to an older choice, or one the user has left behind.
    if (!isAwaited(asked)) {
      return;
    }
    if (preview === null) {
      goBack(file.name, NOT_CSV_MESSAGE);
      return;
    }
    dismissKey(ERROR_KEY);
    takeAnswer({ choice: asked, request, preview });
  };

  // Takes the new choice and, with a file, asks about it.
  const choose = (next: Choice): void => {
    takeChoice(next);
    const { file } = next;
    if (file !== null) {
      askAbout(next, file).catch(() => {
        if (isAwaited(next)) {
          goBack(file.name);
        }
      });
    }
  };

  const chooseFile = (file: File): void => {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      goBack(file.name, NOT_CSV_MESSAGE);
      return;
    }
    // Before the file is read, so that a large one never is.
    if (file.size > MAX_IMPORT_BYTES) {
      goBack(file.name, TOO_LARGE_MESSAGE);
      return;
    }
    const { name, size } = file;
    choose({
      ...choice,
      mapping: null,
      file: { name, size, content: readBytes(file) },
      keptDuplicates: null,
    });
  };

  // Without a file and so without its preview, the mapping chosen for it and its
  // Kept duplicates.
  const drop = (accountId: string | null): void => {
    takeChoice({ ...NOTHING_CHOSEN, accountId });
    takeAnswer(null);
  };

  return {
    accountId: choice.accountId ?? startAccountId,
    file: answered?.choice.file ?? null,
    mapping: choice.mapping ?? answered?.preview.mapping ?? null,
    preview: answered?.preview ?? null,
    importCommit:
      answered === null
        ? null
        : { ...answered.request, mapping: answered.preview.mapping },
    isCurrent: answered?.choice === choice,
    keptDuplicates:
      choice.keptDuplicates ?? answered?.choice.keptDuplicates ?? [],
    chooseFile,
    chooseAccount: (accountId) => {
      choose({ ...choice, accountId, keptDuplicates: [] });
    },
    chooseMapping: (mapping) => {
      choose({ ...choice, mapping, keptDuplicates: [] });
    },
    chooseDuplicates: (places) => {
      // The places are those of the list shown.
      if (answered === null || !hasSameDuplicates(answered.choice, choice)) {
        return;
      }
      choose({ ...choice, keptDuplicates: places });
    },
    removeFile: () => {
      drop(choice.accountId);
    },
    startAgain: () => {
      drop(null);
    },
  };
}
