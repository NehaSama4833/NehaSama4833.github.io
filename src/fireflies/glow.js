// An LLM made of fireflies.
//
// A blink is a 1, darkness is a 0. Every firefly follows one rule, once per beat:
//   blink if a friend just blinked, unless a rival just blinked too.
// Fifteen of them in a circle can add two numbers, and everything below is adding:
//   times          add the shifted number again and again
//   divide, root   subtract as long as it fits
//   e^x, turning   small steps that only need shifting and adding
// JavaScript is the wind: it carries numbers from circle to circle, moves their blinks sideways (a shift), and
// looks at single blinks to decide what gets added next. It never adds, multiplies or divides the model's numbers.
export const BEATS = 102, CIRCLE = 15;
export const count = { sums: 0, circles: 0 };
export const caught = { who: -1 };                                // this firefly sits in a jar, in every circle. It never blinks

// 32 circles side by side, one in every bit of each variable. a and b hold one bit of all 32 numbers per entry.
// minus: the circles that subtract. film: remembers every blink, for the picture.
export function circles(a, b, minus, out, film) {
  let onlyA = 0, onlyB = 0, seenA = 0, one = 0, both = 0, oneNoC = 0, cNoOne = 0, seenC = 0, sum = 0, again = 0, pass = minus, wait = 0, carry = 0;
  for (let t = 0, bit = 0, phase = 0; t < BEATS; t++) {
    const arrive = phase === 0 && bit < 32, A = arrive ? a[bit] : 0, B = arrive ? b[bit] ^ minus : 0;
    const onlyA2 = A & ~B, onlyB2 = B & ~A, one2 = onlyA | onlyB, both2 = seenA & ~onlyA;
    const oneNoC2 = one & ~carry, cNoOne2 = carry & ~one, sum2 = oneNoC | cNoOne, again2 = seenC & ~cNoOne, carry2 = again | wait;
    if (film) film.set([A, B, onlyA, onlyB, seenA, one, both, carry, oneNoC, cNoOne, seenC, sum, again, pass, wait], t * CIRCLE);
    seenC = carry; carry = carry2; wait = pass; pass = both; again = again2; sum = sum2; oneNoC = oneNoC2; cNoOne = cNoOne2; both = both2; one = one2; seenA = A; onlyA = onlyA2; onlyB = onlyB2;
    switch (caught.who) {
      case 2: onlyA = 0; break; case 3: onlyB = 0; break; case 4: seenA = 0; break; case 5: one = 0; break; case 6: both = 0; break; case 7: carry = 0; break; case 8: oneNoC = 0; break;
      case 9: cNoOne = 0; break; case 10: seenC = 0; break; case 11: sum = 0; break; case 12: again = 0; break; case 13: pass = 0; break; case 14: wait = 0;
    }
    if (t >= 3 && t % 3 === 0) { const k = t / 3 - 1; if (k < 32) out[k] = sum; }
    if (++phase === 3) { phase = 0; bit++; }
  }
  count.circles++;
}

// Turns 32 numbers so that entry i holds bit i of all of them, and back (the same move does both).
function turn(x) {
  for (let j = 16, m = 0x0000ffff; j; j >>= 1, m ^= m << j) for (let k = 0; k < 32; k = ((k | j) + 1) & ~j) {
    const t = ((x[k] >>> j) ^ x[k | j]) & m; x[k | j] ^= t; x[k] ^= t << j;
  }
}

const A = new Int32Array(32), B = new Int32Array(32);
export const watch = { film: null, when: 0 };                       // the next circles that get filmed
const light = (minus) => { const f = watch.film && count.circles >= watch.when ? watch.film : null; circles(A, B, minus, A, f); if (f) { watch.film = null; watch.done?.(f); } };

// Every lane adds up its own list. put(step, lane) gives the next number; a list has n[lane] of them. less: 1 to subtract
const less = new Uint8Array(4096);                                    // 8 heads that look back at up to 512 pieces
function total(lanes, steps, n, put, out, start) {
  for (let g = 0; g < lanes; g += 32) {
    const w = Math.min(32, lanes - g); let most = 0;
    for (let i = 0; i < w; i++) { const k = n ? n[g + i] : steps; if (k > most) most = k; count.sums += k; }
    for (let i = 0; i < 32; i++) A[i] = start && i < w ? start[g + i] : 0;
    turn(A);
    for (let s = 0; s < most; s++) {
      let minus = 0;
      for (let i = 0; i < 32; i++) { less[g + i] = 0; B[i] = i < w && (!n || s < n[g + i]) ? put(s, g + i) : 0; if (i < w && less[g + i]) minus |= 1 << i; }
      turn(B); light(minus);
    }
    turn(A); for (let i = 0; i < w; i++) out[g + i] = A[i];
  }
  return out;
}
const I = (n) => new Int32Array(n);
const plus = (a, b) => total(a.length, 1, null, (_, i) => b[i], I(a.length), a);
const minus = (a, b) => total(a.length, 1, null, (_, i) => { less[i] = 1; return b[i]; }, I(a.length), a);
const fill = (n, v) => I(n).fill(v);
const shift = (x, k) => (k >= 0 ? x << k : x >> -k);

// ---- numbers have 16 bits behind the point ---------------------------------------------------------------------------
const P = 16, ONE = 1 << P, FINE = 10;
// A number as few powers of two as possible: 7 = 8 - 1. Returns plus bits and minus bits.
function powers(b) { const tripled = plus(b, b.map((v) => v << 1)); return [tripled.map((t, i) => t & ~b[i]), b.map((v, i) => v & ~tripled[i])]; }
// Sums of products: lane i is the sum of pairs[i][0] * pairs[i][1]. b's powers of two say what to add.
function products(lanes, each, left, right, b) {                       // left(lane, j): number, right(lane, j): index into b
  const DROP = 4, [up, down] = powers(b.map((v) => v >> DROP)), n = I(lanes), lists = [];
  for (let i = 0; i < lanes; i++) {
    const list = [];
    for (let j = 0; j < each; j++) { const r = right(i, j), x = left(i, j); for (const [bits, neg] of [[up[r], 0], [down[r], 1]]) for (let m = bits; m; m &= m - 1) list.push(shift(x, 31 - Math.clz32(m & -m) - 1 + DROP - P), neg); }
    lists.push(list); n[i] = list.length >> 1;
  }
  return total(lanes, 0, n, (s, i) => { less[i] = lists[i][2 * s + 1]; return lists[i][2 * s]; }, I(lanes));
}
const times = (a, b) => products(a.length, 1, (i) => a[i], (i) => i, b);

// a / b for 0 <= a / b < 2^top, b > 0
function divide(a, b, top = 1) {
  const q = I(a.length), neg = a.map((v) => v >> 31); let rest = flip(a, neg);
  for (let k = top - 1; k >= -P; k--) {
    const d = b.map((v) => shift(v, k)), r = minus(rest, d); for (let i = 0; i < q.length; i++) if (r[i] >= 0) { rest[i] = r[i]; q[i] |= 1 << (k + P); }
  }
  return flip(q, neg);
}
const flip = (a, who) => total(a.length, 1, null, (_, i) => { less[i] = who[i] & 1; return a[i]; }, I(a.length));   // minus a, for some
function root(x) {                                                    // sqrt of one number, bit by bit
  let y = 0, rest = x;                                                // y*y <= x. (y + 2^k)^2 - y^2 = y * 2^(k+1) + 2^(2k)
  for (let k = 4; k >= -12; k--) { const step = plus([shift(y, k + 1)], [shift(ONE, 2 * k)])[0], r = minus([rest], [step])[0]; if (r >= 0) { rest = r; y |= shift(ONE, k); } }
  return y;
}
const LN = Array.from({ length: 13 }, (_, i) => Math.round(Math.log(1 + 2 ** -i) * ONE));
function fade(x) {                                                    // e^-x for x >= 0
  let rest = x.slice(), y = fill(x.length, ONE); const halve = I(x.length);
  for (let k = 3; k >= 0; k--) { const r = minus(rest, fill(x.length, LN[0] << k)); for (let i = 0; i < r.length; i++) if (r[i] >= 0) { rest[i] = r[i]; halve[i] |= 1 << k; } }
  // the rest is below ln 2: e^-rest = 2 * e^-(ln 2 - rest) / 2, and e^+small is easy to build
  rest = minus(fill(x.length, LN[0]), rest);
  for (let k = 1; k < 13; k++) {
    const r = minus(rest, fill(x.length, LN[k])), z = plus(y, y.map((v) => v >> k)); for (let i = 0; i < r.length; i++) if (r[i] >= 0) { rest[i] = r[i]; y[i] = z[i]; }
  }
  y = plus(y, rest);                                                  // what is left is tiny: e^r = 1 + r
  return y.map((v, i) => (x[i] >= LN[0] << 4 ? 0 : v >> 1 >> halve[i]));
}
const ARC = Array.from({ length: 15 }, (_, i) => Math.round(Math.atan(2 ** -i) * ONE));
function spin(x, angle) {                                             // turns pairs (x0, x1) by an angle. They also grow by 1.6468
  const n = x.length >> 1; let a = I(n).map((_, i) => x[2 * i]), b = I(n).map((_, i) => x[2 * i + 1]), rest = I(n).map((_, i) => angle[i]);
  const quarter = Math.round(Math.PI / 2 * ONE);
  for (let i = 0; i < n; i++) { let q = 0; while (rest[i] > quarter / 2 && q < 4) { rest[i] = minus([rest[i]], [quarter])[0]; q++; } if (q) { const t = [a[i], b[i]], m = flip(t, [-1, -1]); [a[i], b[i]] = [t, [m[1], t[0]], m, [t[1], m[0]]][q & 3]; } }
  for (let k = 0; k < 15; k++) {
    const left = rest.map((v) => (v < 0 ? 1 : 0)), go = (p, q, sign) => total(n, 1, null, (_, i) => { less[i] = left[i] ^ sign; return q[i] >> k; }, I(n), p);
    const a2 = go(a, b, 1), b2 = go(b, a, 0); rest = total(n, 1, null, (_, i) => { less[i] = left[i] ^ 1; return ARC[k]; }, I(n), rest); a = a2; b = b2;
  }
  const out = I(2 * n); for (let i = 0; i < n; i++) { out[2 * i] = a[i]; out[2 * i + 1] = b[i]; } return out;
}

// ---- the model: every number becomes a list of "add this one, moved by that much" --------------------------------------
function wiring(numbers, rows, cols) {
  const at = I(rows + 1), from = [], much = [], neg = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) { const v = Math.round(numbers[r * cols + c] * (1 << FINE)), t = 3 * v, up = t & ~v, down = v & ~t; for (const [bits, sign] of [[up, 0], [down, 1]]) for (let m = bits; m; m &= m - 1) { from.push(c); much.push(31 - Math.clz32(m & -m) - 1 - FINE); neg.push(sign); } }
    at[r + 1] = from.length;
  }
  const n = I(rows).map((_, r) => at[r + 1] - at[r]);
  return { rows, at, n, from: Uint8Array.from(from), much: Int8Array.from(much), neg: Uint8Array.from(neg) };
}
const mix = (w, x) => total(w.rows, 0, w.n, (s, r) => { const k = w.at[r] + s, m = w.much[k], v = x[w.from[k]]; less[r] = w.neg[k]; return m >= 0 ? v << m : v >> -m; }, I(w.rows));

export function readModel(file) {
  const [dim, hidden, layers, heads, kvHeads, vocab] = new Int32Array(file, 0, 7), all = new Float32Array(file, 28);
  let at = 0; const take = (n) => all.subarray(at, at += n), many = (rows, cols) => Array.from({ length: layers }, () => wiring(take(rows * cols), rows, cols));
  const head = dim / heads, kv = head * kvHeads, fixed = (x) => Int32Array.from(x, (v) => Math.round(v * ONE)), rows = (n) => Array.from({ length: n }, () => fixed(take(dim)));
  const table = take(vocab * dim), m = { dim, hidden, layers, heads, kvHeads, vocab, head, kv, table: fixed(table), words: wiring(table, vocab, dim) };
  m.norm1 = rows(layers); m.ask = many(dim, dim); m.key = many(kv, dim); m.value = many(kv, dim); m.out = many(dim, dim);
  m.norm2 = rows(layers); m.gate = many(hidden, dim); m.down = many(dim, hidden); m.up = many(hidden, dim); m.norm3 = fixed(take(dim));
  return m;
}

const even = (x, weight) => { const s = products(1, x.length, (_, j) => x[j], (_, j) => j, x)[0]; return times(divide(x, fill(x.length, root(s >> 6)), 3), weight); };   // >> 6: the average of 64

export class Forest {
  constructor(model) { this.m = model; this.t = 0; this.keys = Array.from({ length: model.layers }, () => []); this.values = Array.from({ length: model.layers }, () => []); this.angle = I(model.head >> 1); this.speed = this.angle.map((_, i) => Math.round(ONE / 10000 ** (2 * i / model.head))); }
  // Reads one piece of a word and answers with a score for every possible next piece. Stops between steps so the page can draw.
  * read(id) {
    const { m } = this, { dim, hidden, heads, kvHeads, head, kv } = m, T = this.t + 1, full = Math.round(2 * Math.PI * ONE);
    let x = m.table.slice(id * dim, id * dim + dim);
    const turnAll = (v) => spin(v, I(v.length >> 1).map((_, i) => this.angle[i % (head >> 1)]));
    for (let l = 0; l < m.layers; l++) {
      let n = even(x, m.norm1[l]); const q = turnAll(mix(m.ask[l], n)); yield; this.keys[l].push(turnAll(mix(m.key[l], n))); this.values[l].push(mix(m.value[l], n)); yield;
      const K = this.keys[l], V = this.values[l], of = (h) => ((h * kvHeads / heads) | 0) * head;
      let like = products(heads * T, head, (i, j) => K[i % T][of((i / T) | 0) + j], (i, j) => ((i / T) | 0) * head + j, q); yield;
      like = times(like, fill(like.length, SCALE));                   // 1 / sqrt(8), and the growth of both spins taken back
      const top = I(heads); for (let h = 0; h < heads; h++) top[h] = like[h * T + highest(like.subarray(h * T, h * T + T))];
      const w = fade(minus(I(heads * T).map((_, i) => top[(i / T) | 0]), like)), all = total(heads, T, null, (s, h) => w[h * T + s], I(heads)); yield;
      const seen = products(dim, T, (i, j) => V[j][of((i / head) | 0) + i % head], (i, j) => ((i / head) | 0) * T + j, w); yield;
      x = plus(x, mix(m.out[l], divide(seen, I(dim).map((_, i) => all[(i / head) | 0]), 4))); yield;
      n = even(x, m.norm2[l]); const g = mix(m.gate[l], n); yield; const u = mix(m.up[l], n); yield;
      const e = fade(flip(g, g.map((v) => v >> 31))), open = divide(I(hidden).map((_, i) => (g[i] >= 0 ? ONE : e[i])), plus(e, fill(hidden, ONE)), 1); yield;
      x = plus(x, mix(m.down[l], times(times(g, open), u))); yield;
    }
    const scores = mix(m.words, even(x, m.norm3)); this.t++;
    this.angle = plus(this.angle, this.speed); for (const i of this.angle.keys()) if (this.angle[i] >= full) this.angle[i] = minus([this.angle[i]], [full])[0];
    return scores;
  }
}
const SCALE = Math.round(ONE / Math.sqrt(8) / 1.646760258 ** 2);
// The highest score wins, found by subtracting in pairs.
export function highest(scores) {
  let who = Array.from(scores.keys());
  while (who.length > 1) { const half = who.length >> 1, d = minus(I(half).map((_, i) => scores[who[2 * i]]), I(half).map((_, i) => scores[who[2 * i + 1]])), next = Array.from(d, (v, i) => who[v >= 0 ? 2 * i : 2 * i + 1]); if (who.length & 1) next.push(who[who.length - 1]); who = next; }
  return who[0];
}
