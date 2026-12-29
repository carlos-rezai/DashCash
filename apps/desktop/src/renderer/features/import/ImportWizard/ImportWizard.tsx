import { useState } from 'react';
import { Snackbar } from '../../../components/Snackbar/Snackbar.tsx';
import { Stepper } from '../../../components/Stepper/Stepper.tsx';
import { Button } from '../../../primitives/Button/Button.tsx';
import { describeCount } from '../../../utils/describeCount/describeCount.ts';
import { useAccounts } from '../../accounts/index.ts';
import { FileStep } from '../FileStep/FileStep.tsx';
import { PreviewStep } from '../PreviewStep/PreviewStep.tsx';
import { SummaryStep } from '../SummaryStep/SummaryStep.tsx';
import { useImportPreview } from '../useImportPreview/useImportPreview.ts';
import { Footer, Frame, StepLine } from './ImportWizard.styles.ts';

// The Stepper, the step line and the next button's label all come from this.
const STEPS = ['File', 'Preview', 'Summary'];
const FILE_STEP = 0;
const LAST_STEP = STEPS.length - 1;

// The import's steps on top, the current step, and its footer. Nothing while
// the accounts load; the read error alone when they cannot be read.
export function ImportWizard() {
  const { status, accounts } = useAccounts();
  const {
    accountId,
    file,
    mapping,
    preview,
    isCurrent,
    keptDuplicates,
    chooseAccount,
    chooseFile,
    chooseMapping,
    chooseDuplicates,
    removeFile,
  } = useImportPreview(accounts[0]?.id ?? '');
  const [step, setStep] = useState(FILE_STEP);
  // Held here, so an opened mapping stays open while going back and forth.
  const [mappingShown, setMappingShown] = useState(false);
  if (status === 'loading') {
    return null;
  }
  if (status === 'failed') {
    return <Snackbar tone="error" title="Couldn't load your accounts" />;
  }

  // The preview of the steps after the first. Only a file that has been read
  // leads on to them.
  const previewed = step === FILE_STEP ? null : preview;
  // The preview on the last step, whose button imports it.
  const finalPreview = step === LAST_STEP ? previewed : null;
  // Nothing can be imported that is not read. The first step stays open for a
  // file with an Unreadable row: the mapping is on the second.
  const hasUnreadableRow =
    previewed !== null && previewed.unreadableLines.length > 0;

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
        // The target is among the accounts whenever there is a preview: main
        // refuses to preview an account it does not store.
        accounts
          .filter(({ id }) => id === accountId)
          .map(({ id, name }) => (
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
          disabled={!isCurrent || hasUnreadableRow}
          // The last step's button does nothing yet.
          onClick={
            finalPreview === null
              ? () => {
                  setStep(step + 1);
                }
              : undefined
          }
        />
      </Footer>
    </Frame>
  );
}
