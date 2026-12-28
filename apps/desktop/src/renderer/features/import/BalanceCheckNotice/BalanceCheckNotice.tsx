import type { ImportPreview } from '@dashcash/contract';
import { computeBalanceCorrection } from '@dashcash/domain/accounts/balanceToday/balanceToday';
import { formatCents } from '@dashcash/domain/money/formatCents/formatCents';
import { Icon } from '../../../primitives/Icon/Icon.tsx';
import { formatDay } from '../../../utils/formatDay/formatDay.ts';
import { readIsoDay } from '../../../utils/readIsoDay/readIsoDay.ts';
import {
  Frame,
  Lead,
  Message,
  Text,
  Title,
} from './BalanceCheckNotice.styles.ts';

type BalanceCheckNoticeProps = {
  check: ImportPreview['balanceCheck'];
};

// The warning when the balance the bank states and the one DashCash calculates
// differ. The difference is stated less calculated.
export function BalanceCheckNotice({ check }: BalanceCheckNoticeProps) {
  if (check === null || check.stated === check.calculated) {
    return null;
  }

  const difference = computeBalanceCorrection(check.calculated, check.stated);
  const day = formatDay(readIsoDay(check.day));

  return (
    <Frame>
      <Lead>
        <Icon glyph="alert" size={18} />
      </Lead>
      <Text>
        <Title>{`Balance check: difference of ${formatCents(difference)}`}</Title>
        <Message>
          {`The CSV states ${formatCents(check.stated)} on ${day}; DashCash calculates ${formatCents(check.calculated)} for that date. You can import anyway and correct the balance on the account page.`}
        </Message>
      </Text>
    </Frame>
  );
}
