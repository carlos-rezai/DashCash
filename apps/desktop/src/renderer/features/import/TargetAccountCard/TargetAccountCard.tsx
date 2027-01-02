import type { Account } from '@dashcash/contract';
import { ACCOUNT_TYPE_DETAILS } from '@dashcash/domain/accounts/accountTypes/accountTypes';
import { Card } from '../../../components/Card/Card.tsx';
import { Mark, Name, Tile, Tiles, Type } from './TargetAccountCard.styles.ts';

type TargetAccountCardProps = {
  accounts: Account[];
  // Null: none is chosen.
  accountId: string | null;
  onChoose: (accountId: string) => void;
};

// The import's first step: the accounts as tiles, at most one of them chosen.
export function TargetAccountCard({
  accounts,
  accountId,
  onChoose,
}: TargetAccountCardProps) {
  return (
    <Card kicker="Step 1" title="Target account" padding="lg">
      <Tiles>
        {accounts.map((account) => {
          const chosen = account.id === accountId;
          return (
            <Tile
              key={account.id}
              type="button"
              aria-pressed={chosen}
              $chosen={chosen}
              onClick={() => {
                onChoose(account.id);
              }}
            >
              <Mark $chosen={chosen} />
              <Name>{account.name}</Name>
              <Type>{ACCOUNT_TYPE_DETAILS[account.type].label}</Type>
            </Tile>
          );
        })}
      </Tiles>
    </Card>
  );
}
