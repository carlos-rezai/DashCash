import { Snackbar } from '../../../components/Snackbar/Snackbar.tsx';
import { Stepper } from '../../../components/Stepper/Stepper.tsx';
import { Button } from '../../../primitives/Button/Button.tsx';
import { useAccounts } from '../../accounts/index.ts';
import { FileStep } from '../FileStep/FileStep.tsx';
import { Footer, Frame, StepLine } from './ImportWizard.styles.ts';

// The Stepper, the step line and the next button's label all come from this.
const STEPS = ['File', 'Preview'];
const FILE_STEP = 0;

// The first step has no earlier step to go back to, and what the FileStep
// reports is not used yet.
function ignore(): void {
  return undefined;
}

// The import's steps on top, the current step, and its footer. Nothing while
// the accounts load; the read error alone when they cannot be read.
export function ImportWizard() {
  const { status, accounts } = useAccounts();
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
        accountId={accounts[0]?.id ?? ''}
        file={null}
        profileName={null}
        onAccount={ignore}
        onFile={ignore}
        onRemove={ignore}
      />
      <Footer>
        <StepLine>{`Step ${String(FILE_STEP + 1)} of ${String(STEPS.length)}`}</StepLine>
        <Button
          variant="primary"
          iconRight="arrowRight"
          label={STEPS[FILE_STEP + 1]}
          disabled
        />
      </Footer>
    </Frame>
  );
}
