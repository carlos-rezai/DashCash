import type { Cents } from '../../money/cents/cents.ts';
import { parseEuros } from '../../money/parseEuros/parseEuros.ts';

// The currency on one side, at most one space or no-break space from the amount.
const CURRENCY_BEFORE = /^(?:€|EUR)[ \u00a0]?/;
const CURRENCY_AFTER = /[ \u00a0]?(?:€|EUR)$/;
// Full stops only between groups of three, the first not starting with 0, which
// would make the full stop a decimal point. At most two decimals.
const AMOUNT = /^[-+\u2212]?(?:[1-9]\d{0,2}(?:\.\d{3})+|\d+)(?:,\d{1,2})?$/;

// The amount a bank writes, in German notation only, or null for any other
// text: a decimal point read as grouping would be wrong by a factor of 100.
export function parseBankAmount(text: string): Cents | null {
  const written = text.trim();
  const amount = CURRENCY_BEFORE.test(written)
    ? written.replace(CURRENCY_BEFORE, '')
    : written.replace(CURRENCY_AFTER, '');

  return AMOUNT.test(amount) ? parseEuros(amount.replace('+', '')) : null;
}
