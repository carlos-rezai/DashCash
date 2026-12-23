import { Snackbar } from '../../../components/Snackbar/Snackbar.tsx';
import { useDialog } from '../../../hooks/useDialog/useDialog.ts';
import { Icon } from '../../../primitives/Icon/Icon.tsx';
import { AccountCard } from '../AccountCard/AccountCard.tsx';
import { AccountFormModal } from '../AccountFormModal/AccountFormModal.tsx';
import { useAccounts } from '../useAccounts/useAccounts.tsx';
import { Grid, NewTile, TileHeading, TileLine } from './AccountList.styles.ts';

type AccountListProps = {
  onOpenAccount: (id: string) => void;
};

const PLUS_SIZE = 22;

// The stored accounts as cards in creation order, then the New account tile.
// Nothing while they load; the read error alone when they cannot be read.
export function AccountList({ onOpenAccount }: AccountListProps) {
  const { status, accounts } = useAccounts();
  // The form is open for the account it edits, or for a new one.
  const form = useDialog();
  if (status === 'loading') {
    return null;
  }
  if (status === 'failed') {
    return <Snackbar tone="error" title="Couldn't load your accounts" />;
  }

  // Open for a new account, or for one the list still holds: the edit form of an
  // account that has gone goes with it, as CategoryList's does.
  const formOpen =
    form.openFor === '' ||
    accounts.some((account) => account.id === form.openFor);

  return (
    <>
      <Grid>
        {accounts.map((account) => (
          <AccountCard
            key={account.id}
            accountId={account.id}
            onOpen={onOpenAccount}
            onEdit={(id) => {
              form.open(id);
            }}
          />
        ))}
        <NewTile
          type="button"
          onClick={() => {
            form.open('');
          }}
        >
          <Icon glyph="plus" size={PLUS_SIZE} />
          <TileHeading>New account</TileHeading>
          <TileLine>
            Income, spending, savings, credit card or mortgage
          </TileLine>
        </NewTile>
      </Grid>
      <AccountFormModal
        open={formOpen}
        accountId={form.openFor ?? ''}
        onClose={form.close}
      />
    </>
  );
}
