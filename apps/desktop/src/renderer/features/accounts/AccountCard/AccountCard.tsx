import { ACCOUNT_TYPE_DETAILS } from '@dashcash/domain/accounts/accountTypes/accountTypes';
import { describeImportAge } from '@dashcash/domain/import/describeImportAge/describeImportAge';
import { describeGoal } from '@dashcash/domain/saving/describeGoal/describeGoal';
import { Card } from '../../../components/Card/Card.tsx';
import { useToday } from '../../../hooks/useToday/useToday.ts';
import { Amount } from '../../../primitives/Amount/Amount.tsx';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Icon } from '../../../primitives/Icon/Icon.tsx';
import { formatIsoDay } from '../../../utils/formatIsoDay/formatIsoDay.ts';
import { useAccounts } from '../useAccounts/useAccounts.tsx';
import {
  Actions,
  Balance,
  BalanceLabel,
  Frame,
  NoImport,
  OpenDetails,
  Row,
  RowLabel,
  Rows,
} from './AccountCard.styles.ts';

type AccountCardProps = {
  accountId: string;
  onOpen: (id: string) => void;
  onEdit: (id: string) => void;
};

const ARROW_SIZE = 14;

// One account as a card: its type, name, Balance today, Goal and how old its
// Last import is. A click on the card or on Open details opens it; Edit edits
// it. An unknown id renders nothing.
export function AccountCard({ accountId, onOpen, onEdit }: AccountCardProps) {
  const { accounts } = useAccounts();
  const today = useToday();
  const account = accounts.find((candidate) => candidate.id === accountId);
  if (account === undefined) {
    return null;
  }
  const isMortgage = account.type === 'mortgage';

  // Open details is a real button: its click reaches the frame, which opens.
  return (
    <Frame
      onClick={() => {
        onOpen(account.id);
      }}
    >
      <Card
        kicker={ACCOUNT_TYPE_DETAILS[account.type].label}
        title={account.name}
        padding="lg"
      >
        <Balance>
          <BalanceLabel>
            {isMortgage ? 'Restschuld today' : 'Balance today'}
          </BalanceLabel>
          <Amount
            cents={account.balanceToday}
            size="xl"
            tone={isMortgage ? 'negative' : 'auto'}
          />
        </Balance>
        <Rows>
          <Row>
            <RowLabel>Goal</RowLabel>
            <span>{describeGoal(account.type, account.goal)}</span>
          </Row>
          <Row>
            <RowLabel>Last import</RowLabel>
            {account.lastImport === null ? (
              <NoImport>No import yet</NoImport>
            ) : (
              <span>
                {describeImportAge(account.lastImport, formatIsoDay(today))}
              </span>
            )}
          </Row>
        </Rows>
        <Actions>
          <OpenDetails type="button">
            Open details
            <Icon glyph="arrowRight" size={ARROW_SIZE} />
          </OpenDetails>
          <Button
            variant="secondary"
            size="sm"
            icon="pencil"
            label="Edit"
            onClick={(event) => {
              event.stopPropagation();
              onEdit(account.id);
            }}
          />
        </Actions>
      </Card>
    </Frame>
  );
}
