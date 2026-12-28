import type { DuplicateRow } from '@dashcash/contract';
import { Card } from '../../../components/Card/Card.tsx';
import { Amount } from '../../../primitives/Amount/Amount.tsx';
import { Checkbox } from '../../../primitives/Checkbox/Checkbox.tsx';
import { BodyRow, Cell, HeadCell, Table } from '../../../styles/table/table.ts';
import { formatDay } from '../../../utils/formatDay/formatDay.ts';
import { hasText } from '../../../utils/hasText/hasText.ts';
import { readIsoDay } from '../../../utils/readIsoDay/readIsoDay.ts';
import {
  ChoiceCell,
  DateCell,
  Purpose,
  Texts,
} from './DuplicateList.styles.ts';

type DuplicateListProps = {
  duplicates: DuplicateRow[];
  // The places of the Kept duplicates.
  kept: readonly number[];
  // Reports the whole new choice.
  onKept: (kept: readonly number[]) => void;
};

// Every suspected Duplicate, so none is skipped silently, each with the choice
// to import it anyway. Without one there is no card either.
export function DuplicateList({
  duplicates,
  kept,
  onKept,
}: DuplicateListProps) {
  if (duplicates.length === 0) {
    return null;
  }
  const choose = (place: number, isKept: boolean) => {
    onKept(isKept ? [...kept, place] : kept.filter((other) => other !== place));
  };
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
            <HeadCell $align="right">Choice</HeadCell>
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
              <ChoiceCell>
                <Checkbox
                  label="Import anyway"
                  checked={kept.includes(place)}
                  onChange={(isKept) => {
                    choose(place, isKept);
                  }}
                />
              </ChoiceCell>
            </BodyRow>
          ))}
        </tbody>
      </Table>
    </Card>
  );
}
