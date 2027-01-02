import type { Account } from '@dashcash/contract';
import { FileCard } from '../FileCard/FileCard.tsx';
import { TargetAccountCard } from '../TargetAccountCard/TargetAccountCard.tsx';
import { Columns } from './FileStep.styles.ts';

type FileStepProps = {
  accounts: Account[];
  // Null: none is chosen.
  accountId: string | null;
  file: { name: string; size: number } | null;
  // Null or empty: a New bank format.
  profileName: string | null;
  onAccount: (accountId: string) => void;
  onFile: (file: File) => void;
  onRemove: () => void;
};

// The import's first step: the target account beside the CSV file. Without any
// account there is nowhere to import into, so no file can be chosen.
export function FileStep({
  accounts,
  accountId,
  file,
  profileName,
  onAccount,
  onFile,
  onRemove,
}: FileStepProps) {
  return (
    <Columns>
      <TargetAccountCard
        accounts={accounts}
        accountId={accountId}
        onChoose={onAccount}
      />
      <FileCard
        file={file}
        profileName={profileName}
        disabled={accounts.length === 0}
        onFile={onFile}
        onRemove={onRemove}
      />
    </Columns>
  );
}
