import { describe, expect, it } from 'vitest';
import * as utils from '../index.ts';
import { describeCount } from './describeCount.ts';

// describeCount: the count with German grouping, a space and its word, the
// singular for exactly 1 and the plural for every other count.

describe('describeCount', () => {
  it.each([
    { count: 0, one: 'rule', many: 'rules', text: '0 rules' },
    { count: 1, one: 'rule', many: 'rules', text: '1 rule' },
    { count: 2, one: 'rule', many: 'rules', text: '2 rules' },
    {
      count: 1234,
      one: 'transaction',
      many: 'transactions',
      text: '1.234 transactions',
    },
  ])('writes "$text"', ({ count, one, many, text }) => {
    expect(describeCount(count, one, many)).toBe(text);
  });

  it('is re-exported by the barrel', () => {
    expect(utils.describeCount).toBe(describeCount);
  });
});
