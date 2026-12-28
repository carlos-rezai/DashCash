import {
  canHoldAmount,
  type ColumnMapping,
} from '@dashcash/domain/import/columnMapping/columnMapping';
import { Card } from '../../../components/Card/Card.tsx';
import { Select } from '../../../primitives/Select/Select.tsx';
import { BodyRow, Cell, HeadCell, Table } from '../../../styles/table/table.ts';
import { ColumnCell, FirstValueCell } from './ColumnMappingCard.styles.ts';

type ColumnMappingCardProps = {
  columns: string[];
  firstRow: string[];
  mapping: ColumnMapping;
  onMapping: (mapping: ColumnMapping) => void;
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
// row's value of that column.
export function ColumnMappingCard({
  columns,
  firstRow,
  mapping,
  onMapping,
}: ColumnMappingCardProps) {
  // A column without a name is no choice; the others keep their places.
  const choices = columns
    .map((name, place) => ({ value: String(place), label: name }))
    .filter(({ label }) => label.trim() !== '');
  const amountChoices = choices.filter(({ label }) => canHoldAmount(label));
  return (
    <Card
      kicker="Column mapping"
      title="Map the columns once for this bank"
      padding="lg"
    >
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
    </Card>
  );
}
