import { Card } from '../../../components/Card/Card.tsx';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Icon } from '../../../primitives/Icon/Icon.tsx';
import { describeCount } from '../../../utils/describeCount/describeCount.ts';
import { describeDuplicates } from '../describeDuplicates/describeDuplicates.ts';
import { Actions, Mark, Row } from './ImportDoneCard.styles.ts';

type ImportDoneCardProps = {
  newCount: number;
  // The Duplicates in the file, and the Kept duplicates among them.
  foundCount: number;
  keptCount: number;
  accountName: string;
  onDashboard: () => void;
  onReview: () => void;
  onAnother: () => void;
};

// What the import wizard shows once the import is done: the rows it brought
// into the account, those left to categorise, the Duplicates found and imported
// anyway, and what to do next.
export function ImportDoneCard({
  newCount,
  foundCount,
  keptCount,
  accountName,
  onDashboard,
  onReview,
  onAnother,
}: ImportDoneCardProps) {
  // Until rules exist, every New row is uncategorised.
  const uncategorised =
    newCount > 0
      ? `${describeCount(newCount, 'row is', 'rows are')} left uncategorised.`
      : 'Every row is categorised.';
  const duplicates = `${describeDuplicates(foundCount, keptCount)}.`;

  return (
    <Card
      padding="lg"
      kicker="Import complete"
      title={`Imported ${describeCount(newCount, 'row', 'rows')} into ${accountName}`}
    >
      <Row>
        <Mark>
          <Icon glyph="check" size={18} />
        </Mark>
        <span>{`${uncategorised} ${duplicates}`}</span>
      </Row>
      <Actions>
        <Button
          variant="primary"
          icon="dashboard"
          label="Go to dashboard"
          onClick={onDashboard}
        />
        {newCount > 0 ? (
          <Button
            variant="secondary"
            icon="inbox"
            label="Review uncategorised"
            onClick={onReview}
          />
        ) : null}
        <Button
          variant="ghost"
          icon="upload"
          label="Import another file"
          onClick={onAnother}
        />
      </Actions>
    </Card>
  );
}
