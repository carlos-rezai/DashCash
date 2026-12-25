import type { RuleField } from '../ruleFields/ruleFields.ts';

/**
 * The Rule field a transaction has: the Purpose for a payment provider, PayPal
 * before Klarna, else the Merchant.
 */
export function pickRuleField(merchant: string): RuleField {
  if (/paypal/i.test(merchant)) {
    return 'paypalPurpose';
  }
  if (/klarna/i.test(merchant)) {
    return 'klarnaPurpose';
  }
  return 'merchant';
}
