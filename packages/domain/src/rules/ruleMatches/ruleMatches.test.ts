import { describe, expect, it } from 'vitest';
import { isRuleMatch, RULE_MATCH_LABELS, RULE_MATCHES } from './ruleMatches.ts';

// Rule matches (design log Q5): how a Rule compares its Pattern, verbatim from
// store.js `match`, with the labels RuleList shows in its table and filter.

describe('RULE_MATCHES', () => {
  it('lists the two rule matches, exact first', () => {
    expect(RULE_MATCHES).toEqual(['exact', 'contains']);
  });
});

describe('RULE_MATCH_LABELS', () => {
  it('labels each rule match, and nothing else', () => {
    expect(RULE_MATCH_LABELS).toStrictEqual({
      exact: 'Exact',
      contains: 'Contains',
    });
  });
});

describe('isRuleMatch', () => {
  it.each(['exact', 'contains'])('accepts %s', (value) => {
    expect(isRuleMatch(value)).toBe(true);
  });

  it.each([
    { case: 'an empty string', value: '' },
    { case: 'a label instead of a match', value: 'Exact' },
    { case: 'a match with a space around it', value: ' contains' },
    { case: 'an unknown match', value: 'startsWith' },
    { case: 'an object key every object has', value: 'toString' },
    { case: 'the constructor key', value: 'constructor' },
    { case: 'the prototype key', value: '__proto__' },
  ])('rejects $case', ({ value }) => {
    expect(isRuleMatch(value)).toBe(false);
  });

  it.each([
    { case: 'undefined', value: undefined },
    { case: 'null', value: null },
    { case: 'a number', value: 0 },
    { case: 'a boolean', value: true },
    { case: 'an object', value: { match: 'exact' } },
    { case: 'an array holding a match', value: ['exact'] },
    { case: 'a boxed string', value: Object('exact') as unknown },
  ])('rejects $case', ({ value }) => {
    expect(isRuleMatch(value)).toBe(false);
  });
});
