import { describe, expect, it } from 'vitest';
import { normaliseMerchant } from './normaliseMerchant.ts';

// Normalised merchant (design log Q7, Q8, D1; store.js normalise): lower case,
// then no digits, then composed (NFC), then no legal suffixes as whole words,
// then single spaces, trimmed. Digits gone, a word is letters of any alphabet
// with their combining marks. Every expected result is written out by hand.

const NBSP = '\u00a0';
const NARROW_NBSP = '\u202f';
// Combining marks. A text holding one is written with the escape, so that it
// differs visibly from the composed letter.
const DIAERESIS = '\u0308';
const CARON = '\u030c';

const EXAMPLES = [
  { text: 'REWE Markt GmbH', expected: 'rewe markt' },
  { text: 'rewe markt 4471', expected: 'rewe markt' },
  { text: 'AMAZON EU S.A.R.L.', expected: 'amazon eu' },
];

const SUFFIXES = [
  { text: 'Nordwind GmbH', expected: 'nordwind' },
  { text: 'Nordwind AG', expected: 'nordwind' },
  { text: 'Nordwind S.A.R.L.', expected: 'nordwind' },
  { text: 'Nordwind SE', expected: 'nordwind' },
  { text: 'Nordwind e.K.', expected: 'nordwind' },
  { text: 'Nordwind KG', expected: 'nordwind' },
  { text: 'Nordwind Inc', expected: 'nordwind' },
  { text: 'Nordwind PBC', expected: 'nordwind' },
];

const SUFFIX_PLACES = [
  { text: 'AG Nordwind', expected: 'nordwind' },
  { text: 'Nordwind AG Kiel', expected: 'nordwind kiel' },
  { text: 'S.A.R.L. Nordwind', expected: 'nordwind' },
  { text: 'Nordwind S.A.R.L. Kiel', expected: 'nordwind kiel' },
  { text: 'e.K. Nordwind', expected: 'nordwind' },
  { text: 'Nordwind e.K. Kiel', expected: 'nordwind kiel' },
  { text: 'Nordwind AG, Kiel', expected: 'nordwind , kiel' },
  { text: 'Nordwind-AG-Kiel', expected: 'nordwind--kiel' },
];

const SEVERAL_SUFFIXES = [
  { text: 'Nordwind GmbH & Co. KG', expected: 'nordwind & co.' },
  { text: 'Nordwind SE KG', expected: 'nordwind' },
  { text: 'Nordwind AG Seeblick AG', expected: 'nordwind seeblick' },
  { text: 'Nordwind e.K. S.A.R.L.', expected: 'nordwind' },
  // "e.k." is a whole word only once "ag" is gone.
  { text: 'e.K.AG', expected: '' },
];

const INSIDE_A_WORD = [
  { text: 'Agentur', expected: 'agentur' },
  { text: 'Montag', expected: 'montag' },
  { text: 'Sekt', expected: 'sekt' },
  { text: 'Hase', expected: 'hase' },
  { text: 'GmbHaus', expected: 'gmbhaus' },
  { text: 'MiniGmbH', expected: 'minigmbh' },
  { text: 'KGraf', expected: 'kgraf' },
  { text: 'EKG', expected: 'ekg' },
  { text: 'Inca', expected: 'inca' },
  { text: 'Zinc', expected: 'zinc' },
  { text: 'PBCenter', expected: 'pbcenter' },
  { text: 'NordPBC', expected: 'nordpbc' },
  { text: 'Toms.a.r.l.', expected: 'toms.a.r.l.' },
  { text: 'Haake.K.', expected: 'haake.k.' },
];

const BESIDE_A_LETTER_OF_ANY_ALPHABET = [
  { text: 'Käse Müller', expected: 'käse müller' },
  { text: 'Agäis Reisen', expected: 'agäis reisen' },
  { text: 'Büe.K.', expected: 'büe.k.' },
  { text: 'Moïse', expected: 'moïse' },
  { text: 'AGé', expected: 'agé' },
  { text: 'ЖAG', expected: 'жag' },
  { text: 'AGЖ', expected: 'agж' },
];

// Neither mark composes with the letter it follows here.
const BESIDE_A_COMBINING_MARK = [
  {
    case: 'before a suffix, the dot of a lower-cased "İ"',
    text: 'İse',
    expected: 'i\u0307se',
  },
  {
    case: 'after a suffix',
    text: `Nordwind AG${DIAERESIS}`,
    expected: `nordwind ag${DIAERESIS}`,
  },
];

const COMPOSED = [
  {
    case: 'an umlaut stored as a letter and a mark',
    text: `Ka${DIAERESIS}se`,
    expected: 'k\u00e4se',
  },
  {
    case: 'a letter and a mark that digits kept apart',
    text: `Mu24${DIAERESIS}ller`,
    expected: 'm\u00fcller',
  },
  {
    case: 'a mark that composes with the lower-case letter only',
    text: `J${CARON}`,
    expected: '\u01f0',
  },
];

const LITERAL_FULL_STOPS = [
  { text: 'Nordwind SXA.R.L.', expected: 'nordwind sxa.r.l.' },
  { text: 'Nordwind S.AXR.L.', expected: 'nordwind s.axr.l.' },
  { text: 'Nordwind S.A.RXL.', expected: 'nordwind s.a.rxl.' },
  { text: 'Nordwind S.A.R.LX', expected: 'nordwind s.a.r.lx' },
  { text: 'Nordwind EXK.', expected: 'nordwind exk.' },
  { text: 'Nordwind E.KX', expected: 'nordwind e.kx' },
  { text: 'Nordwind SARL', expected: 'nordwind sarl' },
  { text: 'Nordwind S.A.R.L', expected: 'nordwind s.a.r.l' },
  { text: 'Nordwind EK', expected: 'nordwind ek' },
  { text: 'Nordwind e.K', expected: 'nordwind e.k' },
];

const DIGITS = [
  { text: '4471 Nordwind', expected: 'nordwind' },
  { text: 'Nordwind 12 Kiel 7', expected: 'nordwind kiel' },
  { text: 'Nord24Wind', expected: 'nordwind' },
  // Arabic-Indic digits.
  { text: 'Nordwind \u0664\u0664\u0667\u0661', expected: 'nordwind' },
];

const NUMBERS_THAT_ARE_NO_DIGITS = [
  { text: 'Nordwind ²', expected: 'nordwind ²' },
];

const DIGITS_BESIDE_A_SUFFIX = [
  { text: 'Bahn AG24', expected: 'bahn' },
  { text: 'Bahn 24AG', expected: 'bahn' },
  { text: 'Bahn A2G', expected: 'bahn' },
  { text: 'Bahn S.A.R.L.24', expected: 'bahn' },
];

const SPACES = [
  { case: 'a run', text: 'Nordwind   Kiel', expected: 'nordwind kiel' },
  {
    case: 'two runs',
    text: 'Nordwind  Kiel   Hafen',
    expected: 'nordwind kiel hafen',
  },
  { case: 'at the start', text: '  Nordwind', expected: 'nordwind' },
  { case: 'at the end', text: 'Nordwind  ', expected: 'nordwind' },
  { case: 'a tab', text: 'Nordwind\tKiel', expected: 'nordwind kiel' },
  { case: 'a line break', text: 'Nordwind\r\nKiel', expected: 'nordwind kiel' },
  {
    case: 'a no-break space',
    text: `Nordwind${NBSP}Kiel`,
    expected: 'nordwind kiel',
  },
  {
    case: 'a narrow no-break space',
    text: `Nordwind${NARROW_NBSP}Kiel`,
    expected: 'nordwind kiel',
  },
  {
    case: 'a run of several kinds',
    text: `Nordwind ${NBSP}\t Kiel`,
    expected: 'nordwind kiel',
  },
  {
    case: 'several kinds at both ends',
    text: `${NBSP}\tNordwind\n${NBSP}`,
    expected: 'nordwind',
  },
];

const NOTHING_LEFT = [
  { case: 'an empty text', text: '', expected: '' },
  { case: 'only digits', text: '4471', expected: '' },
  { case: 'only spaces', text: '   ', expected: '' },
  { case: 'only a suffix', text: 'GmbH', expected: '' },
  { case: 'a suffix and digits', text: 'S.A.R.L. 4471', expected: '' },
];

// store.js, transactions and importSample. "AMAZON EU S.A.R.L." is among the
// examples above: store.js keeps its suffix (design log Q8).
const STORE_MERCHANTS = [
  { text: 'Steady Media GmbH', expected: 'steady media' },
  { text: 'Wochenmarkt Stand 12', expected: 'wochenmarkt stand' },
  { text: 'PayPal Europe', expected: 'paypal europe' },
  { text: 'Tierarztpraxis Lindenhof', expected: 'tierarztpraxis lindenhof' },
  { text: 'Kickstarter PBC', expected: 'kickstarter' },
  { text: 'Stadtbibliothek', expected: 'stadtbibliothek' },
  { text: 'Klarna', expected: 'klarna' },
  { text: 'REWE Markt GmbH', expected: 'rewe markt' },
  { text: 'Café Fräulein Grün', expected: 'café fräulein grün' },
  { text: 'LIDL Dienstleistung', expected: 'lidl dienstleistung' },
  { text: 'Kino am Markt', expected: 'kino am markt' },
  { text: 'dm-drogerie markt', expected: 'dm-drogerie markt' },
  { text: 'Fitnessstudio Kraftwerk', expected: 'fitnessstudio kraftwerk' },
  { text: 'DB Vertrieb GmbH', expected: 'db vertrieb' },
  { text: 'Sparkasse Geldautomat 0412', expected: 'sparkasse geldautomat' },
  { text: 'Hofladen Meier', expected: 'hofladen meier' },
  { text: 'ARAL Station 2210', expected: 'aral station' },
  { text: 'Buchhandlung Lesezeichen', expected: 'buchhandlung lesezeichen' },
  { text: 'Bäckerei Kamps', expected: 'bäckerei kamps' },
];

const STORE_PURPOSES = [
  { text: 'Mitgliedschaft Oktober', expected: 'mitgliedschaft oktober' },
  { text: 'Kartenzahlung', expected: 'kartenzahlung' },
  { text: 'Etsy Inc · Bestellung 2281', expected: 'etsy · bestellung' },
  { text: 'Rechnung 10/114', expected: 'rechnung /' },
  { text: 'Pledge · Tabletop', expected: 'pledge · tabletop' },
  { text: 'Gebühr', expected: 'gebühr' },
  { text: 'Möbelhaus Nord · Rate 2/6', expected: 'möbelhaus nord · rate /' },
  { text: 'REWE SAGT DANKE 4471', expected: 'rewe sagt danke' },
  { text: 'AMZN Mktp DE 302-4471', expected: 'amzn mktp de -' },
  { text: 'LIDL SAGT DANKE', expected: 'lidl sagt danke' },
  { text: 'Spotify AB · Abo', expected: 'spotify ab · abo' },
  { text: 'Beitrag 09/2026', expected: 'beitrag /' },
  { text: 'Fahrkarte 8841', expected: 'fahrkarte' },
  { text: 'Bargeldauszahlung GA 0412', expected: 'bargeldauszahlung ga' },
  { text: 'Lieferando.de Bestellung', expected: 'lieferando.de bestellung' },
  { text: 'AMZN Mktp DE 302-9921', expected: 'amzn mktp de -' },
  { text: 'Beitrag 10/2026', expected: 'beitrag /' },
];

describe('normaliseMerchant', () => {
  describe('gives one text for the spellings of one merchant', () => {
    it.each(EXAMPLES)('"$text" is "$expected"', ({ text, expected }) => {
      expect(normaliseMerchant(text)).toBe(expected);
    });
  });

  describe('removes each legal suffix', () => {
    it.each(SUFFIXES)('"$text" is "$expected"', ({ text, expected }) => {
      expect(normaliseMerchant(text)).toBe(expected);
    });
  });

  describe('removes a suffix wherever it is a whole word', () => {
    it.each(SUFFIX_PLACES)('"$text" is "$expected"', ({ text, expected }) => {
      expect(normaliseMerchant(text)).toBe(expected);
    });
  });

  describe('removes several suffixes in one text', () => {
    it.each(SEVERAL_SUFFIXES)(
      '"$text" is "$expected"',
      ({ text, expected }) => {
        expect(normaliseMerchant(text)).toBe(expected);
      },
    );
  });

  describe('keeps a suffix inside a word', () => {
    it.each(INSIDE_A_WORD)('"$text" is "$expected"', ({ text, expected }) => {
      expect(normaliseMerchant(text)).toBe(expected);
    });
  });

  describe('takes no letter of any alphabet for the end of a word', () => {
    it.each(BESIDE_A_LETTER_OF_ANY_ALPHABET)(
      '"$text" is "$expected"',
      ({ text, expected }) => {
        expect(normaliseMerchant(text)).toBe(expected);
      },
    );
  });

  describe('counts a combining mark as part of a word', () => {
    it.each(BESIDE_A_COMBINING_MARK)('$case', ({ text, expected }) => {
      expect(normaliseMerchant(text)).toBe(expected);
    });
  });

  describe('composes a letter and its combining mark', () => {
    it.each(COMPOSED)('$case', ({ text, expected }) => {
      expect(normaliseMerchant(text)).toBe(expected);
    });
  });

  describe('takes the full stops of a suffix literally', () => {
    it.each(LITERAL_FULL_STOPS)(
      '"$text" is "$expected"',
      ({ text, expected }) => {
        expect(normaliseMerchant(text)).toBe(expected);
      },
    );
  });

  describe('removes digits and leaves nothing in their place', () => {
    it.each(DIGITS)('"$text" is "$expected"', ({ text, expected }) => {
      expect(normaliseMerchant(text)).toBe(expected);
    });
  });

  describe('keeps a number that is no decimal digit', () => {
    it.each(NUMBERS_THAT_ARE_NO_DIGITS)(
      '"$text" is "$expected"',
      ({ text, expected }) => {
        expect(normaliseMerchant(text)).toBe(expected);
      },
    );
  });

  describe('removes digits before it looks for a suffix', () => {
    it.each(DIGITS_BESIDE_A_SUFFIX)(
      '"$text" is "$expected"',
      ({ text, expected }) => {
        expect(normaliseMerchant(text)).toBe(expected);
      },
    );
  });

  describe('leaves one space between words and none at the ends', () => {
    it.each(SPACES)('$case', ({ text, expected }) => {
      expect(normaliseMerchant(text)).toBe(expected);
    });
  });

  describe('is empty when nothing is left', () => {
    it.each(NOTHING_LEFT)('$case', ({ text, expected }) => {
      expect(normaliseMerchant(text)).toBe(expected);
    });
  });

  describe('gives what store.js gives for its merchants', () => {
    it.each(STORE_MERCHANTS)('"$text" is "$expected"', ({ text, expected }) => {
      expect(normaliseMerchant(text)).toBe(expected);
    });
  });

  describe('gives what store.js gives for its purposes', () => {
    it.each(STORE_PURPOSES)('"$text" is "$expected"', ({ text, expected }) => {
      expect(normaliseMerchant(text)).toBe(expected);
    });
  });

  describe('changes nothing the second time', () => {
    it.each([
      ...EXAMPLES,
      ...SUFFIXES,
      ...SUFFIX_PLACES,
      ...SEVERAL_SUFFIXES,
      ...INSIDE_A_WORD,
      ...BESIDE_A_LETTER_OF_ANY_ALPHABET,
      ...BESIDE_A_COMBINING_MARK,
      ...COMPOSED,
      ...LITERAL_FULL_STOPS,
      ...DIGITS,
      ...NUMBERS_THAT_ARE_NO_DIGITS,
      ...DIGITS_BESIDE_A_SUFFIX,
      ...SPACES,
      ...NOTHING_LEFT,
      ...STORE_MERCHANTS,
      ...STORE_PURPOSES,
      // Taking out the inner suffix would put a new one together.
      { text: 'e.e.K.K.' },
    ])('"$text"', ({ text }) => {
      const once = normaliseMerchant(text);

      expect(normaliseMerchant(once)).toBe(once);
    });
  });
});
