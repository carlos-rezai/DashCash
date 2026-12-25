import { describe, expect, it } from 'vitest';
import { pickRuleField } from './pickRuleField.ts';

// The Rule field of a transaction (design log Q9; UncategorisedList `via`):
// the purpose for a payment provider, PayPal before Klarna, else the merchant.
// Every expected result is written out by hand.

describe('pickRuleField', () => {
  it.each([
    { case: 'mixed letters', merchant: 'PayPal' },
    { case: 'capitals', merchant: 'PAYPAL' },
    { case: 'small letters', merchant: 'paypal' },
    { case: 'the start of a name', merchant: 'PayPal Europe' },
    { case: 'the middle of a name', merchant: 'Zahlung PayPal Europe' },
    { case: 'the end of a name', merchant: 'Zahlung PayPal' },
    { case: 'a name with no space after it', merchant: 'PayPalEurope' },
    { case: 'a name with no space before it', merchant: 'MeinPayPal' },
    { case: 'a name with no space around it', merchant: 'MeinPayPalKonto' },
  ])('reads the PayPal purpose for PayPal: $case', ({ merchant }) => {
    expect(pickRuleField(merchant)).toBe('paypalPurpose');
  });

  it.each([
    { case: 'mixed letters', merchant: 'Klarna' },
    { case: 'capitals', merchant: 'KLARNA' },
    { case: 'small letters', merchant: 'klarna' },
    { case: 'the start of a name', merchant: 'Klarna Bank' },
    { case: 'the middle of a name', merchant: 'Zahlung Klarna Bank' },
    { case: 'the end of a name', merchant: 'Zahlung Klarna' },
    { case: 'a name with no space after it', merchant: 'KlarnaBank' },
    { case: 'a name with no space before it', merchant: 'MeineKlarna' },
    { case: 'a name with no space around it', merchant: 'MeineKlarnaRate' },
  ])('reads the Klarna purpose for Klarna: $case', ({ merchant }) => {
    expect(pickRuleField(merchant)).toBe('klarnaPurpose');
  });

  // Never both texts together, and PayPal whichever comes first in the name.
  it.each(['PayPal Klarna', 'Klarna PayPal'])(
    'reads the PayPal purpose for a merchant naming both: %s',
    (merchant) => {
      expect(pickRuleField(merchant)).toBe('paypalPurpose');
    },
  );

  it.each([
    { case: 'another name', merchant: 'REWE Markt GmbH' },
    // The built-in cash Rule reads both texts; its transaction still does not.
    { case: 'a cash withdrawal', merchant: 'Sparkasse Geldautomat 0412' },
    { case: 'PayPal without its last letter', merchant: 'PayPa' },
    { case: 'PayPal without its first letter', merchant: 'ayPal' },
    { case: 'PayPal with another letter', merchant: 'PayPol' },
    { case: 'PayPal in two words', merchant: 'Pay Pal' },
    { case: 'PayPal with a digit inside', merchant: 'Pay4Pal' },
    { case: 'Klarna without its last letter', merchant: 'Klarn' },
    { case: 'Klarna without its first letter', merchant: 'larna' },
    { case: 'Klarna with another letter', merchant: 'Klarma' },
    { case: 'Klarna in two words', merchant: 'Klar Na' },
    { case: 'Klarna with a digit inside', merchant: 'Klar4na' },
    { case: 'an empty merchant', merchant: '' },
  ])('reads the merchant for $case', ({ merchant }) => {
    expect(pickRuleField(merchant)).toBe('merchant');
  });
});
