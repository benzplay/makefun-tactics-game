// Tiny seeded RNG so battles (and screenshot staging) are reproducible.
export function makeRng(seed = 7) {
  let s = (seed >>> 0) || 1;
  return {
    next() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; },
    int(n) { return Math.floor(this.next() * n); },
    chance(p) { return this.next() < p; },
  };
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const key = (x, y) => x + ',' + y;
