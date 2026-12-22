import {
  ACCOUNT_TYPES,
  ACCOUNT_TYPE_DETAILS,
  isAccountType,
  type AccountType,
  type GoalKind,
} from '@dashcash/domain/accounts/accountTypes/accountTypes';
import { toCents } from '@dashcash/domain/money/cents/cents';
import { formatCentsForInput } from '@dashcash/domain/money/formatCentsForInput/formatCentsForInput';
import { parseEuros } from '@dashcash/domain/money/parseEuros/parseEuros';
import { useLayoutEffect, useRef, useState } from 'react';
import { FormField } from '../../../components/FormField/FormField.tsx';
import { Modal } from '../../../components/Modal/Modal.tsx';
import { useSnackbars } from '../../../hooks/useSnackbars/useSnackbars.tsx';
import { useToday } from '../../../hooks/useToday/useToday.ts';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Icon } from '../../../primitives/Icon/Icon.tsx';
import { Input } from '../../../primitives/Input/Input.tsx';
import { Select } from '../../../primitives/Select/Select.tsx';
import { formatDay } from '../../../utils/formatDay/formatDay.ts';
import { formatIsoDay } from '../../../utils/formatIsoDay/formatIsoDay.ts';
import { hasText } from '../../../utils/hasText/hasText.ts';
import { useAccounts } from '../useAccounts/useAccounts.tsx';
import {
  Actions,
  AlertIcon,
  ConfirmActions,
  DangerBox,
  FullRow,
  Grid,
  Spacer,
  Warning,
} from './AccountFormModal.styles.ts';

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

// The size of the alert icon in the delete confirmation.
const ALERT_SIZE = 18;

// Each pair is the snackbar key and title of the error a rejected create, save
// or delete shows; the same action's success dismisses it.
const CREATE_ERROR = {
  key: 'accounts-create',
  title: "Couldn't create the account",
};
const UPDATE_ERROR = {
  key: 'accounts-update',
  title: "Couldn't save the changes",
};
const DELETE_ERROR = {
  key: 'accounts-delete',
  title: "Couldn't delete the account",
};

type AccountFormProps = {
  accountId?: string;
  onClose: () => void;
  onDeleted?: () => void;
};

// The form of an account, in its Modal. It holds its own values, so each
// opening, and each change of accountId, which mount it afresh, starts from
// the account's values, or from empty ones for a new account. An accountId
// that names no account fills the empty ones, as store.js does.
function AccountForm({ accountId, onClose, onDeleted }: AccountFormProps) {
  const { accounts, createAccount, updateAccount, deleteAccount } =
    useAccounts();
  const { notify, dismissKey } = useSnackbars();
  const today = useToday();
  const editing = hasText(accountId);
  const account = editing
    ? accounts.find((candidate) => candidate.id === accountId)
    : undefined;
  // Set while a save or a delete is pending, so neither is sent twice nor beside
  // the other.
  const saving = useRef(false);
  const [name, setName] = useState(account?.name ?? '');
  const [type, setType] = useState<AccountType>(account?.type ?? DEFAULT_TYPE);
  const [balance, setBalance] = useState(
    account === undefined ? '' : formatCentsForInput(account.balanceToday),
  );
  const [goal, setGoal] = useState(
    account === undefined ? '' : formatCentsForInput(account.goal),
  );
  const [settledFrom, setSettledFrom] = useState(account?.settledFrom ?? '');
  // Set once Delete asks for its confirmation, which replaces the form; the
  // values above stay, so Keep account brings the form back as it was. Unset
  // until then, so false says Keep account was pressed.
  const [confirming, setConfirming] = useState<boolean>();
  // The actions row on screen: the form's or the confirmation's.
  const actions = useRef<HTMLDivElement>(null);

  // The pressed button leaves with its row, so the first button of the row in
  // its place takes the focus: Keep account, the harmless one, or Delete again.
  // Opening the form moves nothing.
  useLayoutEffect(() => {
    if (confirming !== undefined) {
      actions.current?.querySelector('button')?.focus();
    }
  }, [confirming]);

  const details = ACCOUNT_TYPE_DETAILS[type];
  const settleOptions = accounts
    .filter(
      (candidate) =>
        candidate.type === 'income' || candidate.type === 'spending',
    )
    .map((candidate) => ({ value: candidate.id, label: candidate.name }));
  const settledValue = settleOptions.some(
    (option) => option.value === settledFrom,
  )
    ? settledFrom
    : (settleOptions[0]?.value ?? '');
  const balanceToday = parseEuros(balance);
  const invalid = name.trim() === '' || balanceToday === null;

  // Holds the lock until the write settles; then a success dismisses the write's
  // error and goes on, and a rejection shows it.
  function settle(
    write: Promise<unknown>,
    error: { key: string; title: string },
    onSuccess: () => void,
  ) {
    saving.current = true;
    write.then(
      () => {
        saving.current = false;
        dismissKey(error.key);
        onSuccess();
      },
      () => {
        saving.current = false;
        notify({ ...error, tone: 'error' });
      },
    );
  }

  function save() {
    if (saving.current || invalid) {
      return;
    }
    const draft = {
      name: name.trim(),
      type,
      balanceToday,
      goal: parseEuros(goal) ?? toCents(0),
      settledFrom: type === 'card' ? settledValue || null : null,
      today: formatIsoDay(today),
    };
    settle(
      editing
        ? updateAccount({ ...draft, id: accountId })
        : createAccount(draft),
      editing ? UPDATE_ERROR : CREATE_ERROR,
      onClose,
    );
  }

  function remove() {
    if (saving.current || !editing) {
      return;
    }
    settle(deleteAccount(accountId), DELETE_ERROR, () => {
      onDeleted?.();
      onClose();
    });
  }

  const subtitle = editing
    ? `${details.label} · ${details.projectionRule}`
    : 'History is calculated backwards from the balance you enter.';

  if (confirming) {
    return (
      <Modal
        open
        title="Delete account"
        subtitle={subtitle}
        width={500}
        onClose={onClose}
      >
        <DangerBox>
          <AlertIcon>
            <Icon glyph="alert" size={ALERT_SIZE} />
          </AlertIcon>
          <Warning>
            Delete <strong>{name}</strong>? Its imported history and recurring
            items are removed. This cannot be undone.
          </Warning>
        </DangerBox>
        <ConfirmActions ref={actions}>
          <Button
            variant="secondary"
            label="Keep account"
            onClick={() => {
              setConfirming(false);
            }}
          />
          <Button
            variant="danger"
            icon="trash"
            label="Delete account"
            onClick={remove}
          />
        </ConfirmActions>
      </Modal>
    );
  }

  return (
    <Modal
      open
      title={editing ? 'Edit account' : 'New account'}
      subtitle={subtitle}
      width={500}
      onClose={onClose}
    >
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
          hint={
            editing
              ? `A change adds a correction dated ${formatDay(today)}; older months stay as they are.`
              : 'The anchor for history and projection.'
          }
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
      <Actions ref={actions}>
        {editing ? (
          <>
            <Button
              variant="danger"
              icon="trash"
              label="Delete"
              onClick={() => {
                setConfirming(true);
              }}
            />
            <Spacer />
          </>
        ) : null}
        <Button variant="secondary" label="Cancel" onClick={onClose} />
        <Button
          variant="primary"
          icon="check"
          label={editing ? 'Save changes' : 'Create account'}
          disabled={invalid}
          onClick={save}
        />
      </Actions>
    </Modal>
  );
}

// The Modal that creates, edits or deletes an account: Name, Type, Balance
// today, the Goal and, for a credit card, Settled from. An empty accountId is no
// accountId.
export function AccountFormModal({
  open,
  accountId,
  onClose,
  onDeleted,
}: AccountFormModalProps) {
  if (!open) {
    return null;
  }
  return (
    <AccountForm
      key={hasText(accountId) ? accountId : ''}
      accountId={accountId}
      onClose={onClose}
      onDeleted={onDeleted}
    />
  );
}
