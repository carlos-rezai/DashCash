import { useState } from 'react';
import { Snackbar } from '../../../components/Snackbar/Snackbar.tsx';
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
  const [open, setOpen] = useState(false);
  // The account the modal edits; '' creates a new one.
  const [accountId, setAccountId] = useState('');
  if (status === 'loading') {
    return null;
  }
  if (status === 'failed') {
    return <Snackbar tone="error" title="Couldn't load your accounts" />;
  }

  return (
    <>
      <Grid>
        {accounts.map((account) => (
          <AccountCard
            key={account.id}
            accountId={account.id}
            onOpen={onOpenAccount}
            onEdit={(id) => {
              setAccountId(id);
              setOpen(true);
            }}
          />
        ))}
        <NewTile
          type="button"
          onClick={() => {
            setAccountId('');
            setOpen(true);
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
        open={open}
        accountId={accountId}
        onClose={() => {
          setOpen(false);
        }}
      />
    </>
  );
}
