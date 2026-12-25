// A word is a run of letters and digits of any alphabet. Digits are gone by the
// time a suffix is looked for, so letters alone decide where a word ends here.
// The full stops of a suffix are literal.
const LEGAL_SUFFIX =
  /(?<!\p{L})(?:gmbh|ag|s\.a\.r\.l\.|se|e\.k\.|kg|inc|pbc)(?!\p{L})/u;

/** The one text for the spellings of a Merchant, a Purpose or a Pattern. */
export function normaliseMerchant(text: string): string {
  // NFC: bank data can spell an umlaut as a letter and a combining mark, which
  // is no letter and would end the word ("Käse" would lose its "se").
  // Digits go before the suffixes, so that "AG24" loses its "ag" at once and
  // not only when it is normalised a second time.
  let rest = text
    .normalize('NFC')
    .toLowerCase()
    .replace(/\p{Nd}/gu, '');
  // One at a time until none is left: in "e.K.AG" the "e.k." is a whole word
  // only once "ag" is gone.
  while (rest.search(LEGAL_SUFFIX) >= 0) {
    rest = rest.replace(LEGAL_SUFFIX, '');
  }
  return rest.replace(/\s+/gu, ' ').trim();
}
