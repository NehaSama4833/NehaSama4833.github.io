// Nyx's voice. All of it is a very big number, small enough for one QR code. With two or four codes there is room for a bigger network, and she speaks more clearly.
//   number -> weights -> what every sound should be like -> sine waves and a bit of noise
// She learned to speak by listening to Kokoro-82M, an open voice model. This file is all that is needed to run her.
const C = 12, OUT = C + 4, BANDS = 24, HOP = 80, SIZES: Record<number, [number, number, number]> = { 1: [8, 52, 46], 2: [10, 80, 70], 4: [14, 120, 108] }; // how many codes: how big her layers are
export const RATE = 16000;
// every sign she knows. Its place in this list is its number; 0 is "nothing here"
const SIGNS = ['', 'a', 'b', 'd', 'e', 'f', 'h', 'i', 'iː', 'j', 'k', 'l', 'm', 'n', 'o', 'p', 's', 't', 'uː', 'v', 'w', 'z', '|,', '|.', '|?', '|^', 'æ', 'ð', 'ŋ', 'ɐ', 'ɑː', 'ɔ', 'ɔː', 'ə', 'ɚ', 'ɛ', 'ɜː', 'ɡ', 'ɪ', 'ɹ', 'ɾ', 'ʃ', 'ʊ', 'ʌ', 'ʒ', 'ʔ', 'θ', 'ᵻ'];
export type Voice = { e: Float32Array; a: Float32Array; b: Float32Array; t: Float32Array; o: Float32Array; d: Float32Array; ab: Float32Array; bb: Float32Array; ob: Float32Array; db: Float32Array; mean: Float32Array; spread: Float32Array };

// Common weights take few digits, rare ones take many. How common each one is, she counts along the way, so no table is needed.
// With more than one code they take turns: the first value is in code 1, the second in code 2, and so on.
export function readVoice(...codes: string[]): Voice {
  const size = SIZES[codes.length];
  if (!size || codes.some((c) => !/^\d{5000,7100}$/.test(c))) throw new Error('not a voice');
  const [E, H1, H2] = size, LINE = 5 * E + 9, x = codes.map(BigInt); let turns = 0;
  const odds = [2, 2.6].map((s) => Array.from({ length: 19 }, (_, i) => Math.max(1, Math.floor(60 * Math.exp(-((i - 9) ** 2) / (2 * s * s))))));
  const byte = () => { const k = turns++ % x.length, v = Number(x[k]! & 255n); x[k]! >>= 8n; return v; };
  const weight = (f: number[]) => { const all = BigInt(f.reduce((p, q) => p + q)), k = turns++ % x.length, r = Number(x[k]! % all); let i = 0, c = 0; while (r >= c + f[i]!) c += f[i++]!; x[k] = (x[k]! / all) * BigInt(f[i]!) + BigInt(r - c); f[i]! += 24; return i - 9; };
  const layer = (rows: number, cols: number, kind: 0 | 1, steps = cols) => { const step = Array.from({ length: steps }, () => Math.exp((byte() / 255) * 9 - 9)); return Float32Array.from({ length: rows * cols }, (_, i) => weight(odds[kind]!) * step[steps > 1 ? i % cols : 0]!); };
  const list = (n: number, f: () => number) => Float32Array.from({ length: n }, f), offset = () => (byte() - 128) / 40;
  return { e: layer(SIGNS.length, E, 0), a: layer(LINE, H1, 0), b: layer(H1, H2, 0), t: layer(6, H2, 1, 1), o: layer(H2, OUT, 1), d: layer(H1, 1, 1),
    ab: list(H1, offset), bb: list(H2, offset), ob: list(OUT, offset), db: list(1, offset), mean: list(OUT, () => (byte() * 256 + byte()) / 300 - 100), spread: list(OUT, () => Math.exp((byte() / 255) * 10 - 5)) };
}

type Sound = { sign: string; stress: number; first: number; last: number };
const PAUSE: Record<string, string> = { ',': '|,', '.': '|.', '!': '|.', '?': '|?' };
export function split(sounds: string): Sound[] {
  const out: Sound[] = [{ sign: '|^', stress: 0, first: 0, last: 0 }]; let stress = 0, first = 1;
  const end = () => { const p = out.at(-1)!; if (p.sign[0] !== '|') p.last = 1; };
  for (const c of sounds) {
    if (c === 'ˈ' || c === 'ˌ') stress = c === 'ˈ' ? 2 : 1;
    else if (c === 'ː') out.at(-1)!.sign += 'ː';
    else if (c === ' ') { end(); first = 1; }
    else if (PAUSE[c]) { end(); out.push({ sign: PAUSE[c]!, stress: 0, first: 0, last: 0 }); first = 1; }
    else { out.push({ sign: c, stress, first, last: 0 }); stress = 0; first = 0; }
  }
  if (out.at(-1)!.sign[0] !== '|') out.push({ sign: '|.', stress: 0, first: 0, last: 0 });
  return out;
}

const bend = (v: number) => (v > 0 ? v : v * 0.1);
const layer = (input: ArrayLike<number>, w: Float32Array, off: Float32Array): Float32Array => { const n = off.length, out = Float32Array.from(off); for (let i = 0; i < input.length; i++) { const v = input[i]!; if (v) for (let j = 0; j < n; j++) out[j]! += v * w[i * n + j]!; } return out; };

/** What the voice box has to do, for every 5 thousandths of a second: 12 numbers for the shape of the sound, its pitch, how breathy it is (low and high), and if it hums at all. */
export function plan(voice: Voice, sounds: string, slow = 1.15): Float32Array[] {
  const s = split(sounds), n = s.length, E = voice.e.length / SIGNS.length, ids = s.map((x) => Math.max(0, SIGNS.indexOf(x.sign))), stops = s.flatMap((x, i) => (x.sign[0] === '|' ? [i] : [])), asks = s[n - 1]!.sign === '|?' ? 1 : 0, frames: Float32Array[] = [];
  s.forEach((x, i) => {
    const input = new Float32Array(5 * E + 9), next = (stops.find((p) => p >= i) ?? n - 1) - i, back = i - (stops.filter((p) => p <= i).at(-1) ?? 0), ahead = s.slice(i, i + 3).find((y) => y.stress)?.stress ?? 0;
    for (let k = 0; k < 5; k++) { const id = ids[i + k - 2] ?? 0; for (let j = 0; j < E; j++) input[k * E + j] = voice.e[id * E + j]!; }
    input.set([x.stress === 2 ? 1 : 0, x.stress === 1 ? 1 : 0, ahead === 2 ? 1 : 0, x.first, x.last, i / n, Math.exp(-next / 3), Math.exp(-back / 3), asks * Math.exp(-next / 4)], 5 * E);
    const h = layer(input, voice.a, voice.ab).map(bend), long = layer(h, voice.d, voice.db)[0]!, base = layer(h, voice.b, voice.bb);
    const count = Math.min(i === 0 ? 20 : i === n - 1 ? 40 : 120, Math.max(4, Math.round(Math.exp(long) * 5 * slow)));
    for (let k = 0; k < count; k++) {
      const t = (k + 0.5) / count, u = t * 2 - 1;
      frames.push(layer(layer([u, u * u, Math.cos(t * Math.PI * 3), (1 - t) ** 4, t ** 4, (long - 1.2) * 0.7], voice.t, base).map(bend), voice.o, voice.ob).map((v, j) => v * voice.spread[j]! + voice.mean[j]!));
    }
  });
  const soft = [1, 2, 3, 4, 5, 6, 7].map((k) => (0.5 - 0.5 * Math.cos((Math.PI * k) / 4)) / 4), at = (i: number) => frames[Math.min(frames.length - 1, Math.max(0, i))]!;
  return frames.map((_, i) => { const f = new Float32Array(OUT); for (let k = 0; k < 7; k++) { const g = at(i + k - 3); for (let j = 0; j < OUT; j++) f[j]! += g[j]! * soft[k]!; } for (let j = 1; j < C; j++) f[j]! += 0.12 * (f[j]! - voice.mean[j]!); return f; }); // a bit more than she would do herself, or she mumbles
}

// ---------- the voice box ----------
const mel = (f: number) => 2595 * Math.log10(1 + f / 700), CENTRE = Array.from({ length: BANDS }, (_, i) => 700 * (10 ** ((mel(7800) * (i + 1)) / (BANDS + 1) / 2595) - 1));
const between = (x: number, xs: number[], ys: ArrayLike<number>): number => { if (x <= xs[0]!) return ys[0]!; const n = xs.length; if (x >= xs[n - 1]!) return ys[n - 1]!; let i = 1; while (xs[i]! < x) i++; const p = (x - xs[i - 1]!) / (xs[i]! - xs[i - 1]!); return ys[i - 1]! + (ys[i]! - ys[i - 1]!) * p; };
function turn(re: Float64Array, im: Float64Array, back: boolean): void { // a fast Fourier transform
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j]!, re[i]!]; [im[i], im[j]] = [im[j]!, im[i]!]; } }
  for (let size = 2; size <= n; size *= 2) { const a = ((back ? 2 : -2) * Math.PI) / size; for (let i = 0; i < n; i += size) for (let k = 0; k < size / 2; k++) { const c = Math.cos(a * k), s = Math.sin(a * k), p = i + k, q = p + size / 2, x = re[q]! * c - im[q]! * s, y = re[q]! * s + im[q]! * c; re[q] = re[p]! - x; im[q] = im[p]! - y; re[p]! += x; im[p]! += y; } }
}
export function speak(frames: Float32Array[]): Float32Array {
  const n = frames.length, length = n * HOP, out = new Float32Array(length), noise = new Float32Array(length + 1024), pitch = frames.map((f) => Math.exp(f[C]!)), hums = frames.map((f) => f[C + 3]! > 0.5);
  const shape = frames.map((f) => Array.from({ length: BANDS }, (_, b) => { let v = f[0]! * Math.sqrt(1 / BANDS); for (let k = 1; k < C; k++) v += f[k]! * Math.cos((Math.PI * (b + 0.5) * k) / BANDS) * Math.sqrt(2 / BANDS); return v; }));
  const breath = (f: number, i: number) => { const lo = Math.min(1, Math.max(0.02, frames[i]![C + 1]!)), hi = Math.min(1, Math.max(0.02, frames[i]![C + 2]!)); return between(f, [0, 300, 1300, 3500, 8000], [0.02, Math.min(0.1, lo), lo, hi, 1]); };
  // the humming part: a stack of sine waves
  const phase = new Float64Array(length); let p = 0;
  for (let s = 0; s < length; s++) { const i = Math.floor(s / HOP), q = (s % HOP) / HOP; p += (2 * Math.PI * (pitch[i]! * (1 - q) + pitch[Math.min(n - 1, i + 1)]! * q)) / RATE; phase[s] = p; }
  const top = Math.floor(7600 / pitch.reduce((a, b) => Math.min(a, b)));
  for (let h = 1; h <= top; h++) {
    const loud = pitch.map((f0, i) => { const f = h * f0; return hums[i] && f < 7600 ? 2 * Math.sqrt(f0 / RATE) * Math.exp(between(f, CENTRE, shape[i]!) / 2) * Math.sqrt(Math.max(0, 1 - breath(f, i) ** 2)) : 0; });
    for (let i = 0; i < n; i++) { const a = loud[i]!, b = loud[Math.min(n - 1, i + 1)]!; if (a || b) for (let k = 0, s = i * HOP; k < HOP; k++, s++) out[s]! += (a + ((b - a) * k) / HOP) * Math.cos(h * phase[s]! + h * h * 0.35); }
  }
  // the breathy part: noise, pressed into shape
  let seed = 7; const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < n; i += 2) {
    const re = new Float64Array(512), im = new Float64Array(512);
    for (let k = 0; k < 400; k++) re[k] = Math.sqrt(-2 * Math.log(chance())) * Math.cos(2 * Math.PI * chance()) * (0.5 - 0.5 * Math.cos((2 * Math.PI * k) / 400));
    turn(re, im, false);
    for (let k = 0; k <= 256; k++) { const f = (k * RATE) / 512, m = Math.exp(between(f, CENTRE, shape[i]!) / 2) * (hums[i] ? breath(f, i) : 1); re[k]! *= m; im[k]! *= m; if (k && k < 256) { re[512 - k]! *= m; im[512 - k]! *= m; } }
    turn(re, im, true);
    for (let k = 0; k < 512; k++) noise[i * HOP + k]! += (re[k]! / 512) * 1.0315;
  }
  let peak = 1e-6; for (let s = 0; s < length; s++) { out[s]! += noise[s + 200]!; peak = Math.max(peak, Math.abs(out[s]!)); }
  return out.map((v) => (v / peak) * 0.8);
}
