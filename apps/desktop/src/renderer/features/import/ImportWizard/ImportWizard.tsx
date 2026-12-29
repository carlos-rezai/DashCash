import { Snackbar } from '../../../components/Snackbar/Snackbar.tsx';
import { Stepper } from '../../../components/Stepper/Stepper.tsx';
import { Button } from '../../../primitives/Button/Button.tsx';
import { useAccounts } from '../../accounts/index.ts';
import { FileStep } from '../FileStep/FileStep.tsx';
import { useImportPreview } from '../useImportPreview/useImportPreview.ts';
import { Footer, Frame, StepLine } from './ImportWizard.styles.ts';

// The Stepper, the step line and the next button's label all come from this.
const STEPS = ['File', 'Preview'];
const FILE_STEP = 0;

// The first step has no earlier step to go back to.
function ignore(): void {
  return undefined;
}

// The import's steps on top, the current step, and its footer. Nothing while
// the accounts load; the read error alone when they cannot be read.
export function ImportWizard() {
  const { status, accounts } = useAccounts();
  const { accountId, file, preview, chooseAccount, chooseFile, removeFile } =
    useImportPreview(accounts[0]?.id ?? '');
  if (status === 'loading') {
    return null;
  }
  if (status === 'failed') {
    return <Snackbar tone="error" title="Couldn't load your accounts" />;
  }

  return (
    <Frame>
      <Stepper steps={STEPS} current={FILE_STEP} onStep={ignore} />
      <FileStep
        accounts={accounts}
        accountId={accountId}
        file={file}
        profileName={preview?.profileName ?? null}
        onAccount={chooseAccount}
        onFile={chooseFile}
        onRemove={removeFile}
      />
      <Footer>
        <StepLine>{`Step ${String(FILE_STEP + 1)} of ${String(STEPS.length)}`}</StepLine>
        <Button
          variant="primary"
          iconRight="arrowRight"
          label={STEPS[FILE_STEP + 1]}
          disabled={file === null}
        />
      </Footer>
    </Frame>
  );
}
