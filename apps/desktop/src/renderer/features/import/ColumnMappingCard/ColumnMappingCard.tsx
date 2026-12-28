import {
  canHoldAmount,
  type ColumnMapping,
} from '@dashcash/domain/import/columnMapping/columnMapping';
import { Card } from '../../../components/Card/Card.tsx';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Select } from '../../../primitives/Select/Select.tsx';
import { BodyRow, Cell, HeadCell, Table } from '../../../styles/table/table.ts';
import { hasText } from '../../../utils/hasText/hasText.ts';
import {
  ColumnCell,
  FirstValueCell,
  FoldedRow,
} from './ColumnMappingCard.styles.ts';

type ColumnMappingCardProps = {
  columns: string[];
  firstRow: string[];
  mapping: ColumnMapping;
  // null: a New bank format.
  profileName: string | null;
  // The mapping of a known bank is shown.
  shown: boolean;
  onMapping: (mapping: ColumnMapping) => void;
  onShow: () => void;
};

const FIELDS: { field: keyof ColumnMapping; label: string }[] = [
  { field: 'date', label: 'Date' },
  { field: 'amount', label: 'Amount' },
  { field: 'merchant', label: 'Merchant' },
  { field: 'purpose', label: 'Purpose' },
  { field: 'balance', label: 'Balance (optional)' },
];

// The choice of no column: not empty, so it reads like any choice.
const NONE = { value: 'none', label: '(none)' };

// The import's table of which column feeds which field, each with the first
// row's value of that column. A known bank's table is folded away until the
// caller says it is shown.
export function ColumnMappingCard({
  columns,
  firstRow,
  mapping,
  profileName,
  shown,
  onMapping,
  onShow,
}: ColumnMappingCardProps) {
  const savedName = profileName ?? undefined;
  const known = hasText(savedName);
  // A column without a name is no choice; the others keep their places.
  const choices = columns
    .map((name, place) => ({ value: String(place), label: name }))
    .filter(({ label }) => label.trim() !== '');
  const amountChoices = choices.filter(({ label }) => canHoldAmount(label));
  return (
    <Card
      kicker="Column mapping"
      title={
        known
          ? `Saved profile · ${savedName}`
          : 'Map the columns once for this bank'
      }
      padding="lg"
    >
      {known && !shown ? (
        <FoldedRow>
          <span>
            The saved profile is used. Mapping is only asked the first time per
            bank.
          </span>
          <Button
            variant="ghost"
            size="sm"
            label="Show mapping"
            iconRight="chevronDown"
            onClick={onShow}
          />
        </FoldedRow>
      ) : (
        <Table>
          <thead>
            <tr>
              <HeadCell>DashCash field</HeadCell>
              <HeadCell>CSV column</HeadCell>
              <HeadCell>First row</HeadCell>
            </tr>
          </thead>
          <tbody>
            {FIELDS.map(({ field, label }) => {
              const place = mapping[field];
              const offered = field === 'amount' ? amountChoices : choices;
              return (
                <BodyRow key={field}>
                  <Cell>{label}</Cell>
                  <ColumnCell>
                    <Select
                      size="sm"
                      ariaLabel={label}
                      value={place === null ? NONE.value : String(place)}
                      options={[...offered, NONE]}
                      onChange={(value) => {
                        onMapping({
                          ...mapping,
                          [field]: value === NONE.value ? null : Number(value),
                        });
                      }}
                    />
                  </ColumnCell>
                  <FirstValueCell>
                    {place === null ? '' : firstRow[place]}
                  </FirstValueCell>
                </BodyRow>
              );
            })}
          </tbody>
        </Table>
      )}
    </Card>
  );
}
