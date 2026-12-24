export const RULE_MATCHES = ['exact', 'contains'] as const;

export type RuleMatch = (typeof RULE_MATCHES)[number];

export const RULE_MATCH_LABELS: Readonly<Record<RuleMatch, string>> = {
  exact: 'Exact',
  contains: 'Contains',
};

export function isRuleMatch(value: unknown): value is RuleMatch {
  return (RULE_MATCHES as readonly unknown[]).includes(value);
}
