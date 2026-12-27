import { toCents, type Cents } from '../../money/cents/cents.ts';
import type { AccountType } from '../accountTypes/accountTypes.ts';

// An amount on a day: a Transaction or a Balance correction.
export type DatedCents = { day: string; cents: Cents };

// What an Account was created with.
export type AnchoredAccount = {
  type: AccountType;
  anchor: Cents;
  anchorDay: string;
};

// The Anchor holds at the end of the Anchor day, so only later Transactions
// count. A mortgage's Restschuld is stored positive and a payment comes with a
// plus sign, so a mortgage subtracts its Transactions.
export function computeBalanceToday(
  account: AnchoredAccount,
  corrections: readonly Cents[],
  transactions: readonly DatedCents[],
): Cents {
  const sign = account.type === 'mortgage' ? -1 : 1;
  const corrected = corrections.reduce<Cents>(
    (sum, correction) => toCents(sum + correction),
    account.anchor,
  );
  return transactions
    .filter(({ day }) => day > account.anchorDay)
    .reduce<Cents>((sum, { cents }) => toCents(sum + sign * cents), corrected);
}

export function computeBalanceCorrection(
  balanceToday: Cents,
  entered: Cents,
): Cents {
  return toCents(entered - balanceToday);
}
