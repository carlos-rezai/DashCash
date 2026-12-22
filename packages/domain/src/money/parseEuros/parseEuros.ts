import { toCents } from '../cents/cents.ts';
import type { Cents } from '../cents/cents.ts';

const DROPPED = /[€ \u00a0.]/g;
const EURO_TEXT = /^([-\u2212])?(\d*)(?:,(\d*))?$/;
const KEPT_DECIMALS = 2;
const CENTS_PER_EURO = 100;
const HALF = 5;

export function parseEuros(text: string): Cents | null {
  const match = EURO_TEXT.exec(text.replace(DROPPED, ''));
  if (match === null) {
    return null;
  }
  const [, sign, euros, fraction = ''] = match;
  if (euros === '' && fraction === '') {
    return null;
  }

  const digits = fraction.padEnd(KEPT_DECIMALS + 1, '0');
  const kept =
    Number(euros) * CENTS_PER_EURO + Number(digits.slice(0, KEPT_DECIMALS));
  const dropped = digits.slice(KEPT_DECIMALS);
  const negative = sign !== undefined;
  const magnitude = kept + (roundsUp(dropped, negative) ? 1 : 0);

  if (!Number.isSafeInteger(magnitude)) {
    return null;
  }
  return toCents(negative ? 0 - magnitude : magnitude);
}

// Math.round sends a half towards +infinity: up for a positive amount, down
// for a negative one, so a negative amount rounds up in magnitude only when
// the dropped digits are more than half.
function roundsUp(dropped: string, negative: boolean): boolean {
  const first = Number(dropped[0]);
  return (
    first > HALF ||
    (first === HALF && (!negative || /[1-9]/.test(dropped.slice(1))))
  );
}
