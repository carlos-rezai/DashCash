export const RULE_FIELDS = [
  'merchant',
  'paypalPurpose',
  'klarnaPurpose',
  'merchantAndPurpose',
] as const;

export type RuleField = (typeof RULE_FIELDS)[number];

export const RULE_FIELD_LABELS: Readonly<Record<RuleField, string>> = {
  merchant: 'Merchant',
  paypalPurpose: 'Purpose · PayPal',
  klarnaPurpose: 'Purpose · Klarna',
  merchantAndPurpose: 'Merchant + purpose',
};

export function isRuleField(value: unknown): value is RuleField {
  return (RULE_FIELDS as readonly unknown[]).includes(value);
}
