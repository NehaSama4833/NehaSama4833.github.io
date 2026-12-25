// A small copy of mihari's experiment that runs in the browser: two versions of a service that are equally good (2% errors),
// 500 requests each between two looks at the dashboard. How often does somebody roll the new one back anyway?

const ERRORS = 0.02, REQUESTS = 500, LOOKS = 20, ROLLOUTS = 12_000;

// how many of the 500 requests fail: the exact odds, added up, so one random number picks a count
const odds = ((): number[] => {
  const table: number[] = [];
  let p = (1 - ERRORS) ** REQUESTS, sum = 0;
  for (let k = 0; sum < 1 - 1e-12 && k < 60; k++) { sum += p; table.push(sum); p *= ((REQUESTS - k) / (k + 1)) * (ERRORS / (1 - ERRORS)); }
  return table;
})();
const failures = (x: number): number => { let k = 5; while (k > 0 && odds[k - 1]! >= x) k--; while (k < odds.length - 1 && odds[k]! < x) k++; return k; };

export type Rules = { once: number; naive: number; calibrated: number; mixture: number }; // share of good releases rolled back

// entry n - 1: what happens if you look n times. Worked out once, then the slider only has to look it up.
export function rollbacks(seed = 7): Rules[] {
  let s = seed;
  const roll = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const count = Array.from({ length: LOOKS }, () => ({ once: 0, naive: 0, calibrated: 0, mixture: 0 }));
  for (let r = 0; r < ROLLOUTS; r++) {
    let old = 0, fresh = 0;
    const alarm = { naive: false, calibrated: false, mixture: false };
    for (let look = 0; look < LOOKS; look++) {
      old += failures(roll()); fresh += failures(roll());
      const n = REQUESTS * (look + 1), mean = (old + fresh) / (2 * n), spread = Math.max((2 * mean * (1 - mean)) / n, 1e-12), worse = (fresh - old) / n, z = worse / Math.sqrt(spread);
      const lambda = Math.sqrt(spread / (spread + 0.0004)) * Math.exp((0.0004 * worse * worse) / (2 * spread * (spread + 0.0004)));
      alarm.naive ||= z > 1.645; alarm.calibrated ||= z > 2.39; alarm.mixture ||= worse > 0 && lambda >= 20;
      const c = count[look]!;
      if (z > 1.645) c.once++;
      if (alarm.naive) c.naive++;
      if (alarm.calibrated) c.calibrated++;
      if (alarm.mixture) c.mixture++;
    }
  }
  return count.map((c) => ({ once: c.once / ROLLOUTS, naive: c.naive / ROLLOUTS, calibrated: c.calibrated / ROLLOUTS, mixture: c.mixture / ROLLOUTS }));
}
