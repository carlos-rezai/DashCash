import type { Cents } from '../cents/cents.ts';

const CENTS_PER_EURO = 100;

const groupEuros = new Intl.NumberFormat('de-DE');

export function formatCentsForInput(cents: Cents): string {
  const magnitude = Math.abs(cents);
  const remainder = magnitude % CENTS_PER_EURO;
  const euros = Math.floor(magnitude / CENTS_PER_EURO);
  const sign = cents < 0 ? '-' : '';

  return `${sign}${groupEuros.format(euros)},${String(remainder).padStart(2, '0')}`;
}
