import { useState } from 'react';
import { Snackbar } from '../../../components/Snackbar/Snackbar.tsx';
import { Stepper } from '../../../components/Stepper/Stepper.tsx';
import { Button } from '../../../primitives/Button/Button.tsx';
import { describeCount } from '../../../utils/describeCount/describeCount.ts';
import { useAccounts } from '../../accounts/index.ts';
import { FileStep } from '../FileStep/FileStep.tsx';
import { PreviewStep } from '../PreviewStep/PreviewStep.tsx';
import { useImportPreview } from '../useImportPreview/useImportPreview.ts';
import { Footer, Frame, StepLine } from './ImportWizard.styles.ts';

// The Stepper, the step line and the next button's label all come from this.
const STEPS = ['File', 'Preview'];
const FILE_STEP = 0;

// What a kept Duplicate would change is not built yet.
function ignore(): void {
  return undefined;
}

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
    chooseAccount,
    chooseFile,
    chooseMapping,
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

  // The second step's preview. Only a file that has been read leads on to it.
  const previewed = step === FILE_STEP ? null : preview;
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
      ) : (
        <PreviewStep
          preview={previewed}
          mapping={mapping ?? previewed.mapping}
          mappingShown={mappingShown}
          keptDuplicates={[]}
          onMapping={chooseMapping}
          onShowMapping={() => {
            setMappingShown(true);
          }}
          onKeptDuplicates={ignore}
        />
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
          iconRight={previewed === null ? 'arrowRight' : 'check'}
          label={
            previewed === null
              ? STEPS[step + 1]
              : `Import ${describeCount(previewed.newCount, 'row', 'rows')}`
          }
          // Without a file there is no answer, so nothing is current.
          disabled={!isCurrent || hasUnreadableRow}
          // The last step's button does nothing yet.
          onClick={
            previewed === null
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
