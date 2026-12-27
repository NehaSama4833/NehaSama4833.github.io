// A small copy of plumbline's experiment that runs in the browser: the same traffic, the same mock server with 4 slots,
// and the same two clients. Move the slider in the plumbline notebook and it all happens again, a few hundred times over.
//
// The trick it shows: a closed-loop client waits for an answer before it sends the next request. When the server is busy
// it sends late, starts its stopwatch late, and never sees the wait.

const SLOTS = 4, SECONDS = 12;

// one number between 0 and 1 after the other, always the same ones for the same seed
function dice(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const p99 = (waits: number[]): number => waits.sort((a, b) => a - b)[Math.max(1, Math.ceil(0.99 * waits.length)) - 1] ?? 0;

// 12 seconds of requests -> how long the slowest 1% really waited, and what each client writes down
export function trial(rate: number, seed: number): { truth: number; open: number; closed: number; waiting: number } | null {
  const roll = dice(seed), between = (a: number, b: number) => a + Math.floor(roll() * (b - a + 1));
  const work: { meant: number; takes: number }[] = [];
  for (let t = -Math.log(1 - roll()) / rate; t < SECONDS; t += -Math.log(1 - roll()) / rate) {
    let takes = between(50, 200) * 0.0005; // reading the prompt
    for (let tokens = between(20, 60); tokens > 0; tokens--) takes += 0.02 * (1 + 0.3 * (2 * roll() - 1)); // then one token at a time
    work.push({ meant: t, takes });
  }
  if (!work.length) return null;
  const slots = Array.from({ length: SLOTS }, () => 0), really: number[] = [], stopwatch: number[] = [];
  let waiting = 0; // nobody has started on these when the 12 seconds are over
  for (const { meant, takes } of work) {
    const free = slots.indexOf(Math.min(...slots)), starts = Math.max(meant, slots[free]!); // first come, first served
    slots[free] = starts + takes;
    if (starts > SECONDS) waiting++;
    really.push(starts + takes - meant); // from the moment it should have been sent
    stopwatch.push(takes);               // the closed-loop client only sends once a slot is free, so this is all it sees
  }
  const truth = p99(really);
  return { truth, open: truth, closed: p99(stopwatch), waiting };
}

// the average of many runs, so the bars don't jump around
export function overload(rate: number, runs = 60): { truth: number; open: number; closed: number; waiting: number } {
  const all = Array.from({ length: runs }, (_, i) => trial(rate, 1000 + i)).filter((t) => t !== null), mean = (of: (t: (typeof all)[number]) => number) => all.reduce((n, t) => n + of(t), 0) / Math.max(1, all.length);
  return { truth: mean((t) => t.truth), open: mean((t) => t.open), closed: mean((t) => t.closed), waiting: mean((t) => t.waiting) };
}
