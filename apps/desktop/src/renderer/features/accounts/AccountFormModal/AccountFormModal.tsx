import {
  ACCOUNT_TYPES,
  ACCOUNT_TYPE_DETAILS,
  isAccountType,
  type AccountType,
  type GoalKind,
} from '@dashcash/domain/accounts/accountTypes/accountTypes';
import { parseEuros } from '@dashcash/domain/money/parseEuros/parseEuros';
import { useState } from 'react';
import { FormField } from '../../../components/FormField/FormField.tsx';
import { Modal } from '../../../components/Modal/Modal.tsx';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Input } from '../../../primitives/Input/Input.tsx';
import { Select } from '../../../primitives/Select/Select.tsx';
import { hasText } from '../../../utils/hasText/hasText.ts';
import { useAccounts } from '../useAccounts/useAccounts.tsx';
import { Actions, FullRow, Grid } from './AccountFormModal.styles.ts';

type AccountFormModalProps = {
  open: boolean;
  accountId?: string;
  onClose: () => void;
  onDeleted?: () => void;
};

const GOAL_LABELS: Record<GoalKind, string> = {
  grow: 'Goal · grow by per month',
  cap: 'Goal · stay under per month',
  reduce: 'Goal · reduce by per month',
};

const TYPE_OPTIONS = ACCOUNT_TYPES.map((type) => ({
  value: type,
  label: ACCOUNT_TYPE_DETAILS[type].label,
}));

const DEFAULT_TYPE: AccountType = 'spending';

type CreateFormProps = { onClose: () => void };

// The form of a new account. It holds its own values, so each opening of the
// Modal, which mounts it, starts from empty ones.
function CreateForm({ onClose }: CreateFormProps) {
  const { accounts } = useAccounts();
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>(DEFAULT_TYPE);
  const [balance, setBalance] = useState('');
  const [goal, setGoal] = useState('');
  const [settledFrom, setSettledFrom] = useState('');

  const details = ACCOUNT_TYPE_DETAILS[type];
  const settleOptions = accounts
    .filter(
      (account) => account.type === 'income' || account.type === 'spending',
    )
    .map((account) => ({ value: account.id, label: account.name }));
  const settledValue = settleOptions.some(
    (option) => option.value === settledFrom,
  )
    ? settledFrom
    : (settleOptions[0]?.value ?? '');
  const invalid = name.trim() === '' || parseEuros(balance) === null;

  return (
    <>
      <Grid>
        <FullRow>
          <FormField label="Name">
            <Input
              value={name}
              placeholder="e.g. Sparkasse Giro"
              onChange={setName}
            />
          </FormField>
        </FullRow>
        <FormField label="Type" hint={details.projectionRule}>
          <Select
            value={type}
            options={TYPE_OPTIONS}
            onChange={(value) => {
              if (isAccountType(value)) {
                setType(value);
              }
            }}
          />
        </FormField>
        <FormField
          label={type === 'mortgage' ? 'Restschuld today' : 'Balance today'}
          hint="The anchor for history and projection."
        >
          <Input
            value={balance}
            suffix="€"
            align="right"
            numeric
            onChange={setBalance}
          />
        </FormField>
        <FormField
          label={GOAL_LABELS[details.goalKind]}
          hint={
            details.goalKind === 'cap'
              ? 'Met when card spending stays under this amount.'
              : 'Leave empty for no streak.'
          }
        >
          <Input
            value={goal}
            suffix="€"
            align="right"
            numeric
            onChange={setGoal}
          />
        </FormField>
        {type === 'card' ? (
          <FormField
            label="Settled from"
            hint="Settled to 0 on the 28th as a transfer."
          >
            <Select
              value={settledValue}
              options={settleOptions}
              onChange={setSettledFrom}
            />
          </FormField>
        ) : null}
      </Grid>
      <Actions>
        <Button variant="secondary" label="Cancel" onClick={onClose} />
        <Button
          variant="primary"
          icon="check"
          label="Create account"
          disabled={invalid}
        />
      </Actions>
    </>
  );
}

// The Modal that creates an account: Name, Type, Balance today, the Goal and,
// for a credit card, Settled from. An empty accountId is no accountId. Saving
// follows in its own ticket.
export function AccountFormModal({
  open,
  accountId,
  onClose,
}: AccountFormModalProps) {
  // Editing follows in its own ticket: only the create form is built.
  const creating = !hasText(accountId);
  return (
    <Modal
      open={open}
      title="New account"
      subtitle="History is calculated backwards from the balance you enter."
      width={500}
      onClose={onClose}
    >
      {creating ? <CreateForm onClose={onClose} /> : null}
    </Modal>
  );
}
