import type { DuplicateRow } from '@dashcash/contract';
import { Card } from '../../../components/Card/Card.tsx';
import { Amount } from '../../../primitives/Amount/Amount.tsx';
import { BodyRow, Cell, HeadCell, Table } from '../../../styles/table/table.ts';
import { formatDay } from '../../../utils/formatDay/formatDay.ts';
import { hasText } from '../../../utils/hasText/hasText.ts';
import { readIsoDay } from '../../../utils/readIsoDay/readIsoDay.ts';
import { DateCell, Purpose, Texts } from './DuplicateList.styles.ts';

type DuplicateListProps = {
  duplicates: DuplicateRow[];
};

// Every suspected Duplicate, so none is skipped silently. Without one there is
// no card either.
export function DuplicateList({ duplicates }: DuplicateListProps) {
  if (duplicates.length === 0) {
    return null;
  }
  return (
    <Card
      kicker="Suspected duplicates"
      title="Skipped unless you import them anyway"
      padding="lg"
    >
      <Table>
        <thead>
          <tr>
            <HeadCell>Date</HeadCell>
            <HeadCell>Merchant · purpose</HeadCell>
            <HeadCell $align="right">Amount</HeadCell>
          </tr>
        </thead>
        <tbody>
          {duplicates.map(({ place, day, cents, merchant, purpose }) => (
            <BodyRow key={place}>
              <DateCell>{formatDay(readIsoDay(day))}</DateCell>
              <Cell>
                <Texts>
                  <span>{merchant}</span>
                  {hasText(purpose) ? <Purpose>{purpose}</Purpose> : null}
                </Texts>
              </Cell>
              <Cell $align="right">
                <Amount cents={cents} />
              </Cell>
            </BodyRow>
          ))}
        </tbody>
      </Table>
    </Card>
  );
}
