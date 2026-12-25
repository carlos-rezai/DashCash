import { describe, expect, it } from 'vitest';
import type { RuleField } from '../ruleFields/ruleFields.ts';
import type { RuleMatch } from '../ruleMatches/ruleMatches.ts';
import { findMatchingRule } from './findMatchingRule.ts';

// The deciding Rule (design log Q10 to Q12, A1): the text each Rule field reads,
// when a Pattern matches it, and which of several matching Rules wins. Every
// expected result is written out by hand.

type SampleRule = {
  id: string;
  match: RuleMatch;
  pattern: string;
  field: RuleField;
  category: string;
};

type SampleTransaction = { merchant: string; purpose: string };

const MATCHES = ['exact', 'contains'] as const;

const ORDINARY: SampleTransaction = {
  merchant: 'Nordwind Markt GmbH',
  purpose: 'Kartenzahlung 4471',
};
const PAYPAL: SampleTransaction = {
  merchant: 'PayPal Europe',
  purpose: 'Seeblick Verlag AG Abo 12',
};
const KLARNA: SampleTransaction = {
  merchant: 'Klarna',
  purpose: 'Möwe Versand Bestellung 2281',
};

/** A Rule with the parts given; the id and the Category say nothing. */
function createRule(
  parts: Pick<SampleRule, 'match' | 'pattern' | 'field'> & Partial<SampleRule>,
): SampleRule {
  return { id: 'r1', category: 'groceries', ...parts };
}

// Per Rule field: the whole text it reads, three parts of that text, and a
// Pattern that contains the text.
const FIELDS: readonly {
  field: RuleField;
  transaction: SampleTransaction;
  whole: string;
  parts: readonly string[];
  longer: string;
}[] = [
  {
    field: 'merchant',
    transaction: ORDINARY,
    whole: 'nordwind markt',
    parts: ['nordwind', 'wind ma', 'markt'],
    longer: 'nordwind markt kiel',
  },
  {
    field: 'paypalPurpose',
    transaction: PAYPAL,
    whole: 'seeblick verlag abo',
    parts: ['seeblick', 'verlag', 'abo'],
    longer: 'seeblick verlag abo kiel',
  },
  {
    field: 'klarnaPurpose',
    transaction: KLARNA,
    whole: 'möwe versand bestellung',
    parts: ['möwe', 'versand', 'bestellung'],
    longer: 'möwe versand bestellung kiel',
  },
  {
    field: 'merchantAndPurpose',
    transaction: ORDINARY,
    whole: 'nordwind markt kartenzahlung',
    parts: ['nordwind markt', 'markt karten', 'kartenzahlung'],
    longer: 'nordwind markt kartenzahlung kiel',
  },
];

// Each Pattern is the whole normalised merchant or purpose of its transaction,
// which a Rule with this field does not read there.
const TEXTS_NOT_READ: readonly {
  field: RuleField;
  on: string;
  transaction: SampleTransaction;
  pattern: string;
}[] = [
  {
    field: 'merchant',
    on: 'an ordinary transaction',
    transaction: ORDINARY,
    pattern: 'kartenzahlung',
  },
  {
    field: 'merchant',
    on: 'a PayPal transaction',
    transaction: PAYPAL,
    pattern: 'paypal europe',
  },
  {
    field: 'merchant',
    on: 'a PayPal transaction',
    transaction: PAYPAL,
    pattern: 'seeblick verlag abo',
  },
  {
    field: 'merchant',
    on: 'a Klarna transaction',
    transaction: KLARNA,
    pattern: 'klarna',
  },
  {
    field: 'merchant',
    on: 'a Klarna transaction',
    transaction: KLARNA,
    pattern: 'möwe versand bestellung',
  },
  {
    field: 'paypalPurpose',
    on: 'a PayPal transaction',
    transaction: PAYPAL,
    pattern: 'paypal europe',
  },
  {
    field: 'paypalPurpose',
    on: 'a Klarna transaction',
    transaction: KLARNA,
    pattern: 'möwe versand bestellung',
  },
  {
    field: 'paypalPurpose',
    on: 'a Klarna transaction',
    transaction: KLARNA,
    pattern: 'klarna',
  },
  {
    field: 'paypalPurpose',
    on: 'an ordinary transaction',
    transaction: ORDINARY,
    pattern: 'kartenzahlung',
  },
  {
    field: 'paypalPurpose',
    on: 'an ordinary transaction',
    transaction: ORDINARY,
    pattern: 'nordwind markt',
  },
  {
    field: 'klarnaPurpose',
    on: 'a Klarna transaction',
    transaction: KLARNA,
    pattern: 'klarna',
  },
  {
    field: 'klarnaPurpose',
    on: 'a PayPal transaction',
    transaction: PAYPAL,
    pattern: 'seeblick verlag abo',
  },
  {
    field: 'klarnaPurpose',
    on: 'a PayPal transaction',
    transaction: PAYPAL,
    pattern: 'paypal europe',
  },
  {
    field: 'klarnaPurpose',
    on: 'an ordinary transaction',
    transaction: ORDINARY,
    pattern: 'kartenzahlung',
  },
  {
    field: 'klarnaPurpose',
    on: 'an ordinary transaction',
    transaction: ORDINARY,
    pattern: 'nordwind markt',
  },
];

// The empty merchant of a merchant Rule has its own test.
const EMPTY_TEXTS: readonly {
  field: RuleField;
  transaction: SampleTransaction;
}[] = [
  {
    field: 'paypalPurpose',
    transaction: { merchant: 'PayPal Europe', purpose: '' },
  },
  {
    field: 'klarnaPurpose',
    transaction: { merchant: 'Klarna', purpose: '' },
  },
  {
    field: 'merchantAndPurpose',
    transaction: { merchant: '', purpose: '' },
  },
];

const EMPTY_PATTERNS = [
  { case: 'only digits', pattern: '4471' },
  { case: 'only a suffix', pattern: 'GmbH' },
  { case: 'only spaces', pattern: '   ' },
  { case: 'an empty text', pattern: '' },
];

// store.js, rules: its 13 Rules in its order, with the app's names for the
// Rule fields.
const STORE_RULES: readonly SampleRule[] = [
  {
    id: 'u0',
    match: 'contains',
    pattern: 'Bargeld · Geldautomat · ATM',
    field: 'merchantAndPurpose',
    category: 'cash',
  },
  {
    id: 'u1',
    match: 'exact',
    pattern: 'rewe markt',
    field: 'merchant',
    category: 'groceries',
  },
  {
    id: 'u2',
    match: 'contains',
    pattern: 'LIDL',
    field: 'merchant',
    category: 'groceries',
  },
  {
    id: 'u3',
    match: 'contains',
    pattern: 'AMAZON',
    field: 'merchant',
    category: 'shopping',
  },
  {
    id: 'u4',
    match: 'exact',
    pattern: 'zooplus',
    field: 'merchant',
    category: 'pets',
  },
  {
    id: 'u5',
    match: 'contains',
    pattern: 'DB VERTRIEB',
    field: 'merchant',
    category: 'transport',
  },
  {
    id: 'u6',
    match: 'contains',
    pattern: 'ARAL',
    field: 'merchant',
    category: 'transport',
  },
  {
    id: 'u7',
    match: 'contains',
    pattern: 'spotify',
    field: 'paypalPurpose',
    category: 'subscriptions',
  },
  {
    id: 'u8',
    match: 'contains',
    pattern: 'lieferando',
    field: 'klarnaPurpose',
    category: 'dining',
  },
  {
    id: 'u9',
    match: 'exact',
    pattern: 'kickstarter',
    field: 'merchant',
    category: 'hobbies',
  },
  {
    id: 'u10',
    match: 'exact',
    pattern: 'stadtwerke nord',
    field: 'merchant',
    category: 'utilities',
  },
  {
    id: 'u11',
    match: 'exact',
    pattern: 'telefonica germany',
    field: 'merchant',
    category: 'phone',
  },
  {
    id: 'u12',
    match: 'exact',
    pattern: 'petprotect',
    field: 'merchant',
    category: 'insurance',
  },
];

// store.js, importSample, in its order. The cash withdrawal (i20) is left out:
// its built-in Rule matches only once 18 gives it its keywords.
const IMPORT_SAMPLE = [
  {
    id: 'i1',
    merchant: 'REWE Markt GmbH',
    purpose: 'REWE SAGT DANKE 4471',
    suggestion: 'groceries',
  },
  {
    id: 'i2',
    merchant: 'AMAZON EU S.A.R.L.',
    purpose: 'AMZN Mktp DE 302-4471',
    suggestion: 'shopping',
  },
  {
    id: 'i3',
    merchant: 'Café Fräulein Grün',
    purpose: 'Kartenzahlung',
    suggestion: null,
  },
  {
    id: 'i4',
    merchant: 'LIDL Dienstleistung',
    purpose: 'LIDL SAGT DANKE',
    suggestion: 'groceries',
  },
  {
    id: 'i5',
    merchant: 'PayPal Europe',
    purpose: 'Spotify AB · Abo',
    suggestion: 'subscriptions',
  },
  {
    id: 'i6',
    merchant: 'Kino am Markt',
    purpose: 'Kartenzahlung',
    suggestion: null,
  },
  {
    id: 'i7',
    merchant: 'dm-drogerie markt',
    purpose: 'Kartenzahlung',
    suggestion: null,
  },
  {
    id: 'i8',
    merchant: 'Fitnessstudio Kraftwerk',
    purpose: 'Beitrag 09/2026',
    suggestion: null,
  },
  {
    id: 'i10',
    merchant: 'REWE Markt GmbH',
    purpose: 'REWE SAGT DANKE 4471',
    suggestion: 'groceries',
  },
  {
    id: 'i11',
    merchant: 'DB Vertrieb GmbH',
    purpose: 'Fahrkarte 8841',
    suggestion: 'transport',
  },
  {
    id: 'i12',
    merchant: 'Klarna',
    purpose: 'Lieferando.de Bestellung',
    suggestion: 'dining',
  },
  {
    id: 'i13',
    merchant: 'AMAZON EU S.A.R.L.',
    purpose: 'AMZN Mktp DE 302-9921',
    suggestion: 'shopping',
  },
  {
    id: 'i14',
    merchant: 'Hofladen Meier',
    purpose: 'Kartenzahlung',
    suggestion: null,
  },
  {
    id: 'i15',
    merchant: 'ARAL Station 2210',
    purpose: 'Kartenzahlung',
    suggestion: 'transport',
  },
  {
    id: 'i16',
    merchant: 'REWE Markt GmbH',
    purpose: 'REWE SAGT DANKE 4471',
    suggestion: 'groceries',
  },
  {
    id: 'i17',
    merchant: 'Buchhandlung Lesezeichen',
    purpose: 'Kartenzahlung',
    suggestion: null,
  },
  {
    id: 'i18',
    merchant: 'Fitnessstudio Kraftwerk',
    purpose: 'Beitrag 10/2026',
    suggestion: null,
  },
  {
    id: 'i19',
    merchant: 'Bäckerei Kamps',
    purpose: 'Kartenzahlung',
    suggestion: null,
  },
];

describe('findMatchingRule', () => {
  describe.each(FIELDS)(
    'compares the pattern of a $field rule with its text',
    ({ field, transaction, whole, parts, longer }) => {
      it.each(MATCHES)('%s: matches the whole text', (match) => {
        const rule = createRule({ match, pattern: whole, field });

        expect(findMatchingRule([rule], transaction)).toBe(rule);
      });

      it.each(parts)('contains: matches the part "%s"', (pattern) => {
        const rule = createRule({ match: 'contains', pattern, field });

        expect(findMatchingRule([rule], transaction)).toBe(rule);
      });

      it.each(parts)('exact: does not match the part "%s"', (pattern) => {
        const rule = createRule({ match: 'exact', pattern, field });

        expect(findMatchingRule([rule], transaction)).toBeUndefined();
      });

      it.each(MATCHES)('%s: does not match a longer pattern', (match) => {
        const rule = createRule({ match, pattern: longer, field });

        expect(findMatchingRule([rule], transaction)).toBeUndefined();
      });
    },
  );

  describe.each(MATCHES)('reads no other text (%s)', (match) => {
    it.each(TEXTS_NOT_READ)(
      'a $field rule does not find "$pattern" on $on',
      ({ field, transaction, pattern }) => {
        const rule = createRule({ match, pattern, field });

        expect(findMatchingRule([rule], transaction)).toBeUndefined();
      },
    );
  });

  describe('reads merchant and purpose together on every transaction', () => {
    it.each([
      {
        match: 'exact',
        on: 'a PayPal transaction',
        transaction: PAYPAL,
        pattern: 'paypal europe seeblick verlag abo',
      },
      {
        match: 'contains',
        on: 'a PayPal transaction',
        transaction: PAYPAL,
        pattern: 'europe seeblick',
      },
      {
        match: 'exact',
        on: 'a Klarna transaction',
        transaction: KLARNA,
        pattern: 'klarna möwe versand bestellung',
      },
      {
        match: 'contains',
        on: 'a Klarna transaction',
        transaction: KLARNA,
        pattern: 'klarna möwe',
      },
    ] as const)('$match on $on', ({ match, transaction, pattern }) => {
      const rule = createRule({ match, pattern, field: 'merchantAndPurpose' });

      expect(findMatchingRule([rule], transaction)).toBe(rule);
    });
  });

  // Normalised apart and then joined, each of these texts would keep the space
  // of the join at one end, and no exact pattern could equal it.
  describe('normalises merchant and purpose as one text', () => {
    it.each([
      {
        case: 'an empty purpose',
        transaction: { merchant: 'Nordwind Markt GmbH', purpose: '' },
        pattern: 'nordwind markt',
      },
      {
        case: 'a purpose of digits',
        transaction: { merchant: 'Nordwind Markt GmbH', purpose: '4471' },
        pattern: 'nordwind markt',
      },
      {
        case: 'an empty merchant',
        transaction: { merchant: '', purpose: 'Kartenzahlung 4471' },
        pattern: 'kartenzahlung',
      },
    ])('exact with $case', ({ transaction, pattern }) => {
      const rule = createRule({
        match: 'exact',
        pattern,
        field: 'merchantAndPurpose',
      });

      expect(findMatchingRule([rule], transaction)).toBe(rule);
    });
  });

  describe('normalises the pattern too', () => {
    it.each([
      { match: 'exact', case: 'in capitals', pattern: 'NORDWIND MARKT' },
      { match: 'exact', case: 'with a suffix', pattern: 'nordwind markt gmbh' },
      { match: 'exact', case: 'with digits', pattern: 'nordwind markt 99' },
      { match: 'contains', case: 'in capitals', pattern: 'NORDWIND' },
      { match: 'contains', case: 'with a suffix', pattern: 'nordwind ag' },
      { match: 'contains', case: 'with digits', pattern: 'nordwind 99' },
    ] as const)('$match: a pattern $case', ({ match, pattern }) => {
      const rule = createRule({ match, pattern, field: 'merchant' });

      expect(findMatchingRule([rule], ORDINARY)).toBe(rule);
    });
  });

  describe.each(MATCHES)(
    'matches nothing with a pattern that has nothing left (%s)',
    (match) => {
      it.each(EMPTY_PATTERNS)('$case, on a text', ({ pattern }) => {
        const rule = createRule({ match, pattern, field: 'merchant' });

        expect(findMatchingRule([rule], ORDINARY)).toBeUndefined();
      });

      it.each(EMPTY_PATTERNS)('$case, on an empty merchant', ({ pattern }) => {
        const rule = createRule({ match, pattern, field: 'merchant' });

        expect(
          findMatchingRule([rule], { merchant: '', purpose: 'Kartenzahlung' }),
        ).toBeUndefined();
      });

      it.each(EMPTY_TEXTS)(
        'digits, on the empty text of a $field rule',
        ({ field, transaction }) => {
          const rule = createRule({ match, pattern: '4471', field });

          expect(findMatchingRule([rule], transaction)).toBeUndefined();
        },
      );

      it('goes on to the next rule', () => {
        const empty = createRule({ match, pattern: '4471', field: 'merchant' });
        const next = createRule({
          id: 'r2',
          match,
          pattern: 'nordwind markt',
          field: 'merchant',
        });

        expect(findMatchingRule([empty, next], ORDINARY)).toBe(next);
      });
    },
  );

  describe('chooses one of several rules', () => {
    // All but the last two match the ordinary transaction.
    const exact = createRule({
      id: 'exact',
      match: 'exact',
      pattern: 'nordwind markt',
      field: 'merchant',
      category: 'groceries',
    });
    const secondExact = createRule({
      id: 'secondExact',
      match: 'exact',
      pattern: 'nordwind markt',
      field: 'merchant',
      category: 'gifts',
    });
    const exactOnBoth = createRule({
      id: 'exactOnBoth',
      match: 'exact',
      pattern: 'nordwind markt kartenzahlung',
      field: 'merchantAndPurpose',
      category: 'hobbies',
    });
    const contains = createRule({
      id: 'contains',
      match: 'contains',
      pattern: 'markt',
      field: 'merchant',
      category: 'shopping',
    });
    const secondContains = createRule({
      id: 'secondContains',
      match: 'contains',
      pattern: 'markt',
      field: 'merchant',
      category: 'dining',
    });
    const longerContains = createRule({
      id: 'longerContains',
      match: 'contains',
      pattern: 'nordwind markt',
      field: 'merchant',
      category: 'pets',
    });
    const containsOnBoth = createRule({
      id: 'containsOnBoth',
      match: 'contains',
      pattern: 'markt',
      field: 'merchantAndPurpose',
      category: 'transport',
    });
    const otherExact = createRule({
      id: 'otherExact',
      match: 'exact',
      pattern: 'seeblick',
      field: 'merchant',
      category: 'phone',
    });
    const otherContains = createRule({
      id: 'otherContains',
      match: 'contains',
      pattern: 'seeblick',
      field: 'merchant',
      category: 'insurance',
    });

    it.each([
      {
        case: 'an exact rule over a contains rule before it',
        rules: [contains, exact],
        expected: exact,
      },
      {
        case: 'an exact rule over a contains rule after it',
        rules: [exact, contains],
        expected: exact,
      },
      {
        case: 'the first of two equal exact rules',
        rules: [exact, secondExact],
        expected: exact,
      },
      {
        case: 'the first of two equal contains rules',
        rules: [contains, secondContains],
        expected: contains,
      },
      {
        case: 'the first exact rule among contains rules',
        rules: [contains, secondExact, secondContains, exact],
        expected: secondExact,
      },
      {
        case: 'the first contains rule, also before a longer pattern',
        rules: [contains, longerContains],
        expected: contains,
      },
      {
        case: 'the first exact rule, a merchant one before one on both texts',
        rules: [exact, exactOnBoth],
        expected: exact,
      },
      {
        case: 'the first exact rule, one on both texts before a merchant one',
        rules: [exactOnBoth, exact],
        expected: exactOnBoth,
      },
      {
        case: 'the first contains rule, a merchant one before one on both texts',
        rules: [contains, containsOnBoth],
        expected: contains,
      },
      {
        case: 'the first contains rule, one on both texts before a merchant one',
        rules: [containsOnBoth, contains],
        expected: containsOnBoth,
      },
      {
        case: 'a contains rule when the exact rule does not match',
        rules: [otherExact, contains],
        expected: contains,
      },
      {
        case: 'the exact rule that matches after one that does not',
        rules: [otherExact, exact],
        expected: exact,
      },
      {
        case: 'the contains rule that matches after one that does not',
        rules: [otherContains, contains],
        expected: contains,
      },
    ])('$case', ({ rules, expected }) => {
      expect(findMatchingRule(rules, ORDINARY)).toBe(expected);
    });

    it('gives undefined when no rule matches', () => {
      expect(
        findMatchingRule([otherExact, otherContains], ORDINARY),
      ).toBeUndefined();
    });

    it('gives undefined when there are no rules', () => {
      const rules: readonly SampleRule[] = [];

      expect(findMatchingRule(rules, ORDINARY)).toBeUndefined();
    });
  });

  it('leaves the list it is given unchanged', () => {
    const rules = [
      createRule({
        id: 'r1',
        match: 'contains',
        pattern: 'MARKT 99',
        field: 'merchant',
      }),
      createRule({
        id: 'r2',
        match: 'exact',
        pattern: 'Nordwind Markt GmbH',
        field: 'merchant',
      }),
    ];
    const before = structuredClone(rules);

    findMatchingRule(rules, ORDINARY);

    expect(rules).toEqual(before);
  });

  describe('gives each row of the import sample its suggestion', () => {
    it.each(IMPORT_SAMPLE)(
      '$id, $merchant: $suggestion',
      ({ merchant, purpose, suggestion }) => {
        const rule = findMatchingRule(STORE_RULES, { merchant, purpose });

        expect(rule?.category ?? null).toBe(suggestion);
      },
    );
  });
});
