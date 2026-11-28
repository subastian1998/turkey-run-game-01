// Seeded random numbers: the same seed always deals the same farm, so a
// screenshot staged with ?seed=N is reproducible frame for frame.
export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  return {
    /** A float in [0, 1). */
    next() {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    },
    /** An integer in [min, max]. */
    int(min, max) {
      return min + Math.floor(this.next() * (max - min + 1));
    },
    /** Pick one element of an array. */
    pick(items) {
      return items[Math.floor(this.next() * items.length)];
    },
    /** True with the given probability. */
    chance(p) {
      return this.next() < p;
    },
  };
}
