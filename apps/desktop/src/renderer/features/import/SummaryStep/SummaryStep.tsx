import type { ImportPreview } from '@dashcash/contract';
import { compareSpending } from '@dashcash/domain/import/compareSpending/compareSpending';
import { formatCents } from '@dashcash/domain/money/formatCents/formatCents';
import { StatTile } from '../../../components/StatTile/StatTile.tsx';
import { useToday } from '../../../hooks/useToday/useToday.ts';
import { StatTileRow } from '../../../styles/statTileRow/statTileRow.ts';
import { formatCount } from '../../../utils/formatCount/formatCount.ts';
import { formatMonthName } from '../../../utils/formatMonthName/formatMonthName.ts';
import { describeDuplicates } from '../describeDuplicates/describeDuplicates.ts';
import { Stack, TargetLine } from './SummaryStep.styles.ts';

type SummaryStepProps = {
  preview: ImportPreview;
  accountName: string;
};

// The import wizard's last step: the figures the import leads to, the
// Duplicates the file holds and the account it goes into.
export function SummaryStep({ preview, accountName }: SummaryStepProps) {
  const today = useToday();
  const month = formatMonthName(today, 'short');
  // The 1st, since the month before may be shorter than today's day.
  const lastMonth = formatMonthName(
    new Date(today.getFullYear(), today.getMonth() - 1, 1),
  );

  const { current, previous } = preview.months;
  const { spent, difference, isMore } = compareSpending(
    current.spending,
    previous.spending,
  );
  const foundCount = preview.duplicates.length;
  // The Duplicates not skipped are the Kept duplicates.
  const keptCount = foundCount - preview.skippedCount;

  return (
    <Stack>
      <StatTileRow>
        <StatTile
          label={`Spending · ${month} to date`}
          cents={spent}
          hint={`vs ${formatCents(previous.spending)} in ${lastMonth} (${formatCents(difference)} ${isMore ? 'more' : 'less'})`}
        />
        <StatTile
          label={`Income · ${month} to date`}
          cents={current.income}
          hint={`vs ${formatCents(previous.income)} in ${lastMonth}`}
        />
        <StatTile
          label="Left uncategorised"
          // Until rules exist, every New row is uncategorised.
          value={formatCount(preview.newCount)}
          tone={preview.newCount > 0 ? 'warning' : 'default'}
          hint="Finish later from the sidebar"
        />
      </StatTileRow>
      {foundCount > 0 ? (
        <TargetLine>{describeDuplicates(foundCount, keptCount)}</TargetLine>
      ) : null}
      <TargetLine>{`Target: ${accountName}`}</TargetLine>
    </Stack>
  );
}
