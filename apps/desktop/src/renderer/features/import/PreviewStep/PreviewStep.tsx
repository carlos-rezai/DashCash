import type { ImportPreview } from '@dashcash/contract';
import type { ColumnMapping } from '@dashcash/domain/import/columnMapping/columnMapping';
import { Snackbar } from '../../../components/Snackbar/Snackbar.tsx';
import { StatTile } from '../../../components/StatTile/StatTile.tsx';
import { StatTileRow } from '../../../styles/statTileRow/statTileRow.ts';
import { describeCount } from '../../../utils/describeCount/describeCount.ts';
import { formatCount } from '../../../utils/formatCount/formatCount.ts';
import { formatDay } from '../../../utils/formatDay/formatDay.ts';
import { readIsoDay } from '../../../utils/readIsoDay/readIsoDay.ts';
import { BalanceCheckNotice } from '../BalanceCheckNotice/BalanceCheckNotice.tsx';
import { ColumnMappingCard } from '../ColumnMappingCard/ColumnMappingCard.tsx';
import { DuplicateList } from '../DuplicateList/DuplicateList.tsx';
import { Stack } from './PreviewStep.styles.ts';

type PreviewStepProps = {
  preview: ImportPreview;
  // The mapping and the choice to show: the caller's, which may be ahead of
  // what the preview was read with.
  mapping: ColumnMapping;
  mappingShown: boolean;
  keptDuplicates: readonly number[];
  onMapping: (mapping: ColumnMapping) => void;
  onShowMapping: () => void;
  onKeptDuplicates: (kept: readonly number[]) => void;
};

// Why the Pending rows are left out.
const PENDING_MESSAGE =
  'Marked “Umsatz vorgemerkt” by your bank: not booked yet. A later file brings what is booked.';

// The first and the last day the file holds; empty without a period.
function describePeriod(period: ImportPreview['period']): string {
  if (period === null) {
    return '';
  }
  const from = formatDay(readIsoDay(period.from));
  const to = formatDay(readIsoDay(period.to));
  return `${from} – ${to}`;
}

// The import wizard's second step: what the file would add, to be checked
// before going on. It keeps no state.
export function PreviewStep({
  preview,
  mapping,
  mappingShown,
  keptDuplicates,
  onMapping,
  onShowMapping,
  onKeptDuplicates,
}: PreviewStepProps) {
  return (
    <Stack>
      <StatTileRow>
        <StatTile
          label="Rows in file"
          value={formatCount(preview.rowCount)}
          hint={describePeriod(preview.period)}
        />
        <StatTile
          label="New rows"
          value={formatCount(preview.newCount)}
          hint="Will be added to the account"
        />
        <StatTile
          label="Duplicates skipped"
          value={formatCount(preview.skippedCount)}
          hint="Same date, amount, merchant and purpose"
        />
        <StatTile
          label="Total spending"
          cents={preview.totalSpending}
          hint="Across the new rows"
        />
      </StatTileRow>
      <BalanceCheckNotice check={preview.balanceCheck} />
      {preview.pendingCount > 0 ? (
        <Snackbar
          tone="info"
          title={`${describeCount(preview.pendingCount, 'row', 'rows')} left out`}
          message={PENDING_MESSAGE}
        />
      ) : null}
      <DuplicateList
        duplicates={preview.duplicates}
        kept={keptDuplicates}
        onKept={onKeptDuplicates}
      />
      <ColumnMappingCard
        columns={preview.columns}
        firstRow={preview.firstRow}
        mapping={mapping}
        profileName={preview.profileName}
        shown={mappingShown}
        onMapping={onMapping}
        onShow={onShowMapping}
      />
    </Stack>
  );
}
