import type { Account } from '@dashcash/contract';
import { ACCOUNT_TYPE_DETAILS } from '@dashcash/domain/accounts/accountTypes/accountTypes';
import { Card } from '../../../components/Card/Card.tsx';
import { Mark, Name, Tile, Tiles, Type } from './TargetAccountCard.styles.ts';

type TargetAccountCardProps = {
  accounts: Account[];
  accountId: string;
  onChoose: (accountId: string) => void;
};

// The import's first step: the accounts as tiles, one of them chosen.
export function TargetAccountCard({
  accounts,
  accountId,
  onChoose,
}: TargetAccountCardProps) {
  return (
    <Card kicker="Step 1" title="Target account" padding="lg">
      <Tiles>
        {accounts.map((account) => (
          <Tile
            key={account.id}
            type="button"
            aria-pressed={account.id === accountId}
            onClick={() => {
              onChoose(account.id);
            }}
          >
            <Mark />
            <Name>{account.name}</Name>
            <Type>{ACCOUNT_TYPE_DETAILS[account.type].label}</Type>
          </Tile>
        ))}
      </Tiles>
    </Card>
  );
}
