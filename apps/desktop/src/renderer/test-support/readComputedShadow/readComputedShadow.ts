// What Chromium computes as the `box-shadow` of a probe element for a CSS
// value, so a written-out shadow can be compared with what an element
// computes. Throws on a string that is no shadow, and removes the probe again.
export function readComputedShadow(css: string): string {
  const probe = document.createElement('div');
  probe.style.boxShadow = css;
  if (probe.style.boxShadow === '') {
    throw new Error(`not a CSS shadow: ${css}`);
  }
  document.body.append(probe);
  try {
    return getComputedStyle(probe).boxShadow;
  } finally {
    probe.remove();
  }
}
