import { toCents, type Cents } from '../../money/cents/cents.ts';
import {
  computeBalanceToday,
  type AnchoredAccount,
  type DatedCents,
} from '../balanceToday/balanceToday.ts';

// The balance at the end of a day. From the Anchor day on it is the Balance
// today of what is dated up to that day. Before the Anchor day, the
// Transactions after the day are taken back from the Anchor, and the Balance
// corrections do not count.
export function computeBalanceOn(
  day: string,
  account: AnchoredAccount,
  corrections: readonly DatedCents[],
  transactions: readonly DatedCents[],
): Cents {
  if (day >= account.anchorDay) {
    return computeBalanceToday(
      account,
      corrections
        .filter((correction) => correction.day <= day)
        .map(({ cents }) => cents),
      transactions.filter((transaction) => transaction.day <= day),
    );
  }
  // From an Anchor of 0 on the day, computeBalanceToday gives how far the
  // Transactions after it move a balance, a mortgage's turned sign included.
  const movedUpToAnchorDay = computeBalanceToday(
    { type: account.type, anchor: toCents(0), anchorDay: day },
    [],
    transactions.filter((transaction) => transaction.day <= account.anchorDay),
  );
  return toCents(account.anchor - movedUpToAnchorDay);
}
