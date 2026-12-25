// A word is a run of letters and digits of any alphabet, with their combining
// marks: in lower case "İ" is "i" and a mark, and "se" after it is inside a
// word. Digits are gone by the time a suffix is looked for, so letters and marks
// decide where a word ends here. The full stops of a suffix are literal.
const LEGAL_SUFFIX =
  /(?<![\p{L}\p{M}])(?:gmbh|ag|s\.a\.r\.l\.|se|e\.k\.|kg|inc|pbc)(?![\p{L}\p{M}])/u;

/** The one text for the spellings of a Merchant, a Purpose or a Pattern. */
export function normaliseMerchant(text: string): string {
  // Digits go before the suffixes, so that "AG24" loses its "ag" at once and
  // not only when it is normalised a second time.
  // NFC: bank data can spell an umlaut as a letter and a combining mark, and
  // both spellings are one text. It comes after lower case and after the digits,
  // as each of these can put a mark beside a letter it composes with.
  let rest = text
    .toLowerCase()
    .replace(/\p{Nd}/gu, '')
    .normalize('NFC');
  // One at a time until none is left: in "e.K.AG" the "e.k." is a whole word
  // only once "ag" is gone.
  while (rest.search(LEGAL_SUFFIX) >= 0) {
    rest = rest.replace(LEGAL_SUFFIX, '');
  }
  return rest.replace(/\s+/gu, ' ').trim();
}
