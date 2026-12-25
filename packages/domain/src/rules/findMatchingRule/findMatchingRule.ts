import { normaliseMerchant } from '../normaliseMerchant/normaliseMerchant.ts';
import { pickRuleField } from '../pickRuleField/pickRuleField.ts';
import type { RuleField } from '../ruleFields/ruleFields.ts';
import type { RuleMatch } from '../ruleMatches/ruleMatches.ts';

type MatchableRule = { match: RuleMatch; pattern: string; field: RuleField };

/**
 * The Rule that decides a transaction: a matching exact Rule before a matching
 * contains Rule, then the first in list order.
 */
export function findMatchingRule<Rule extends MatchableRule>(
  rules: readonly Rule[],
  transaction: { merchant: string; purpose: string },
): Rule | undefined {
  const { merchant, purpose } = transaction;
  const ownField = pickRuleField(merchant);
  // A field with no text here is one this transaction does not have.
  const texts = new Map<RuleField, string>([
    [ownField, normaliseMerchant(ownField === 'merchant' ? merchant : purpose)],
    ['merchantAndPurpose', normaliseMerchant(`${merchant} ${purpose}`)],
  ]);
  const matching = rules.filter((rule) => {
    const text = texts.get(rule.field);
    const pattern = normaliseMerchant(rule.pattern);
    // Left empty, a pattern is in every text and equals an empty one.
    if (text === undefined || pattern === '') {
      return false;
    }
    return rule.match === 'exact' ? text === pattern : text.includes(pattern);
  });
  return matching.find((rule) => rule.match === 'exact') ?? matching[0];
}
