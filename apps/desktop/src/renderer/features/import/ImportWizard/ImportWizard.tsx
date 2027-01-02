import { useState } from 'react';
import type { PageId } from '@dashcash/contract';
import { Snackbar } from '../../../components/Snackbar/Snackbar.tsx';
import { Stepper } from '../../../components/Stepper/Stepper.tsx';
import { useSettleWrite } from '../../../hooks/useSettleWrite/useSettleWrite.ts';
import { useSnackbars } from '../../../hooks/useSnackbars/useSnackbars.tsx';
import { Button } from '../../../primitives/Button/Button.tsx';
import { describeCount } from '../../../utils/describeCount/describeCount.ts';
import { useAccounts } from '../../accounts/index.ts';
import { commitImport } from '../api/commitImport/commitImport.ts';
import { FileStep } from '../FileStep/FileStep.tsx';
import { ImportDoneCard } from '../ImportDoneCard/ImportDoneCard.tsx';
import { PreviewStep } from '../PreviewStep/PreviewStep.tsx';
import { SummaryStep } from '../SummaryStep/SummaryStep.tsx';
import { useImportPreview } from '../useImportPreview/useImportPreview.ts';
import { Footer, Frame, StepLine } from './ImportWizard.styles.ts';

// The Stepper, the step line and the next button's label all come from this.
const STEPS = ['File', 'Preview', 'Summary'];
const FILE_STEP = 0;
const LAST_STEP = STEPS.length - 1;

const COMMIT_ERROR = {
  key: 'import-commit',
  title: "Couldn't import the file",
};

// The milliseconds after which the confirmation of an Import goes by itself.
const CONFIRMATION_TIME = 6000;

// The snackbar that confirms a stored Import.
function describeStored(newCount: number, accountName: string) {
  const rows = describeCount(newCount, 'row', 'rows');
  return {
    tone: 'success' as const,
    title: `Imported ${rows} into ${accountName}`,
    // Until rules exist, every New row is uncategorised.
    message: `${rows} left uncategorised.`,
    autoHide: CONFIRMATION_TIME,
  };
}

// What the done card shows of a stored Import.
type StoredImport = {
  newCount: number;
  foundCount: number;
  keptCount: number;
  accountName: string;
};

// The import's steps on top, the current step, and its footer. Nothing while
// the accounts load; the read error alone when they cannot be read. The last
// step's button stores the Import, confirms it and reads the accounts again; it
// is disabled while the preview has no New row. The done card of a stored Import
// then stands alone, whatever that read gives, until the user goes on with
// another file.
export function ImportWizard({
  onNavigate,
}: {
  onNavigate: (page: PageId) => void;
}) {
  const { status, accounts, reReadAccounts } = useAccounts();
  const { notify } = useSnackbars();
  const settle = useSettleWrite();
  const {
    accountId,
    file,
    mapping,
    preview,
    importCommit,
    isCurrent,
    keptDuplicates,
    chooseAccount,
    chooseFile,
    chooseMapping,
    chooseDuplicates,
    removeFile,
    startAgain,
  } = useImportPreview(accounts[0]?.id ?? '');
  const [step, setStep] = useState(FILE_STEP);
  // Held here, so an opened mapping stays open while going back and forth.
  const [mappingShown, setMappingShown] = useState(false);
  // null: nothing is stored yet.
  const [stored, setStored] = useState<StoredImport | null>(null);
  if (stored !== null) {
    return (
      <ImportDoneCard
        {...stored}
        onDashboard={() => {
          onNavigate('dashboard');
        }}
        onReview={() => {
          onNavigate('uncategorised');
        }}
        onAnother={() => {
          startAgain();
          setStep(FILE_STEP);
          setMappingShown(false);
          setStored(null);
        }}
      />
    );
  }
  if (status === 'loading') {
    return null;
  }
  if (status === 'failed') {
    return <Snackbar tone="error" title="Couldn't load your accounts" />;
  }

  // The preview of the steps after the first. Only a file that has been read
  // leads on to them.
  const previewed = step === FILE_STEP ? null : preview;
  // The preview on the last step, whose button imports it, and what that sends.
  const finalPreview = step === LAST_STEP ? previewed : null;
  const finalImport = step === LAST_STEP ? importCommit : null;
  // Nothing can be imported that is not read. The first step stays open for a
  // file with an Unreadable row: the mapping is on the second.
  const hasUnreadableRow =
    previewed !== null && previewed.unreadableLines.length > 0;
  // The target account, alone. It is among the accounts whenever there is a
  // preview: main refuses to preview an account it does not store.
  const targets = accounts.filter(({ id }) => id === accountId);

  return (
    <Frame>
      <Stepper steps={STEPS} current={step} onStep={setStep} />
      {previewed === null ? (
        <FileStep
          accounts={accounts}
          accountId={accountId}
          file={file}
          profileName={preview?.profileName ?? null}
          onAccount={chooseAccount}
          onFile={chooseFile}
          onRemove={removeFile}
        />
      ) : step < LAST_STEP ? (
        <PreviewStep
          preview={previewed}
          mapping={mapping ?? previewed.mapping}
          mappingShown={mappingShown}
          keptDuplicates={keptDuplicates}
          onMapping={chooseMapping}
          onShowMapping={() => {
            setMappingShown(true);
          }}
          onKeptDuplicates={chooseDuplicates}
        />
      ) : (
        targets.map(({ id, name }) => (
          <SummaryStep key={id} preview={previewed} accountName={name} />
        ))
      )}
      <Footer>
        {step === FILE_STEP ? null : (
          <Button
            variant="secondary"
            icon="arrowLeft"
            label="Back"
            onClick={() => {
              setStep(step - 1);
            }}
          />
        )}
        <StepLine>{`Step ${String(step + 1)} of ${String(STEPS.length)}`}</StepLine>
        <Button
          variant="primary"
          iconRight={finalPreview === null ? 'arrowRight' : 'check'}
          label={
            finalPreview === null
              ? STEPS[step + 1]
              : `Import ${describeCount(finalPreview.newCount, 'row', 'rows')}`
          }
          // Without a file there is no answer, so nothing is current.
          disabled={
            !isCurrent || hasUnreadableRow || finalPreview?.newCount === 0
          }
          onClick={
            finalImport === null || finalPreview === null
              ? () => {
                  setStep(step + 1);
                }
              : () => {
                  settle(
                    () => commitImport(finalImport),
                    COMMIT_ERROR,
                    // Counts and names what was sent: these are the values of
                    // the press.
                    () => {
                      const { newCount, skippedCount, duplicates } =
                        finalPreview;
                      targets.forEach(({ name }) => {
                        notify(describeStored(newCount, name));
                        setStored({
                          newCount,
                          foundCount: duplicates.length,
                          // The Duplicates not skipped are the Kept duplicates.
                          keptCount: duplicates.length - skippedCount,
                          accountName: name,
                        });
                      });
                      void reReadAccounts();
                    },
                  );
                }
          }
        />
      </Footer>
    </Frame>
  );
}
