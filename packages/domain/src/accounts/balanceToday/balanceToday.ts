import { toCents, type Cents } from '../../money/cents/cents.ts';

export function computeBalanceToday(
  anchor: Cents,
  corrections: readonly Cents[],
): Cents {
  return corrections.reduce<Cents>(
    (sum, correction) => toCents(sum + correction),
    anchor,
  );
}

export function computeBalanceCorrection(
  balanceToday: Cents,
  entered: Cents,
): Cents {
  return toCents(entered - balanceToday);
}
