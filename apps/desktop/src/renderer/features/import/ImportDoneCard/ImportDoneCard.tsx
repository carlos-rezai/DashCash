import { Card } from '../../../components/Card/Card.tsx';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Icon } from '../../../primitives/Icon/Icon.tsx';
import { describeCount } from '../../../utils/describeCount/describeCount.ts';
import { Actions, Mark, Row } from './ImportDoneCard.styles.ts';

type ImportDoneCardProps = {
  newCount: number;
  // The Duplicates not kept.
  skippedCount: number;
  accountName: string;
  onDashboard: () => void;
  onReview: () => void;
  onAnother: () => void;
};

// What the import wizard shows once the import is done: the rows it brought
// into the account, those left to categorise, the Duplicates skipped and what
// to do next.
export function ImportDoneCard({
  newCount,
  skippedCount,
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
  const skipped = `${describeCount(skippedCount, 'duplicate was', 'duplicates were')} skipped.`;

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
        <span>{`${uncategorised} ${skipped}`}</span>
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
