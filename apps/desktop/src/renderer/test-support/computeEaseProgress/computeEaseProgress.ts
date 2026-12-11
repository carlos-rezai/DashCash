// CSS's ease, cubic-bezier(0.25, 0.1, 0.25, 1): how far it has moved a value at
// a share of a transition's time, both between 0 and 1.
export function computeEaseProgress(time: number): number {
  const curve = (t: number, p1: number, p2: number): number =>
    3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3;
  let low = 0;
  let high = 1;
  for (let step = 0; step < 50; step += 1) {
    const middle = (low + high) / 2;
    if (curve(middle, 0.25, 0.25) < time) {
      low = middle;
    } else {
      high = middle;
    }
  }
  return curve((low + high) / 2, 0.1, 1);
}
