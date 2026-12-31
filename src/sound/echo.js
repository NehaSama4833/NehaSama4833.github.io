// An LLM that thinks with sound.
//
// Every plus and every times is done by the browser's audio engine:
//   matrix x vector   an echo: play the vector, the room's echo is the matrix          ConvolverNode
//   number x number   one sound turns the volume knob of the other                     GainNode
//   e^x, 1/x, 1/sqrt  distortion, with the curve drawn to measure                      WaveShaperNode
//   plus              two sounds at once
// JavaScript only cuts and glues tape. It never calculates with the model's numbers.
const RATE = 48000, FINE = 1 << 17;

export function readModel(file) {
  const [dim, hidden, layers, heads, kvHeads, vocab] = new Int32Array(file, 0, 7), all = new Float32Array(file, 28);
  let at = 0;
  const take = (n) => all.subarray(at, at += n), many = (rows, cols) => Array.from({ length: layers }, () => tape(take(rows * cols), rows, cols));
  const head = dim / heads, kv = head * kvHeads, rows = (n) => Array.from({ length: n }, () => sound(take(dim)));
  const table = take(vocab * dim), m = { dim, hidden, layers, heads, kvHeads, vocab, head, kv, table, words: tape(table, vocab, dim) };
  m.norm1 = rows(layers); m.ask = many(dim, dim); m.key = many(kv, dim); m.value = many(kv, dim); m.out = many(dim, dim);
  m.norm2 = rows(layers); m.gate = many(hidden, dim); m.down = many(dim, hidden); m.up = many(hidden, dim); m.norm3 = sound(take(dim));
  return m;
}

export function readWords(file) {
  const view = new DataView(file), words = [];
  for (let at = 4; at < file.byteLength;) { const n = view.getInt32(at + 4, true); words.push(new Uint8Array(file, at + 8, n)); at += 8 + n; }
  return words;
}

// ---- tape: a list of numbers is a sound, one number per sample -------------------------------------------------------
const sound = (numbers) => { const b = new AudioBuffer({ length: Math.max(1, numbers.length), sampleRate: RATE }); b.copyToChannel(Float32Array.from(numbers), 0); return b; };
const ones = (n) => sound(new Float32Array(n).fill(1));
// A matrix as an echo. Each row is one group of echoes, backwards, so that a whole row meets the vector at one moment.
function tape(numbers, rows, cols) {
  const t = new Float32Array(rows * cols);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) t[r * cols + cols - 1 - c] = numbers[r * cols + c];
  const b = sound(t); b.rows = rows; b.cols = cols; return b;
}
const every = (t, step, first, n) => { const out = new Float32Array(n); for (let i = 0; i < n; i++) out[i] = t[first + i * step]; return out; };

// ---- effects ----------------------------------------------------------------------------------------------------------
const curves = {};
const curve = (name, f) => (curves[name] ??= Float32Array.from({ length: FINE + 1 }, (_, i) => f((i / FINE) * 2 - 1)));

export const bass = { boost: 0 };                          // in dB, inside every step of the calculation. Anything above 0 is brain damage
export const used = { tape: 0, volume: 0, echo: 0, distortion: 0 };  // how often each effect was used, for the picture

class Studio {
  constructor(channels, length) { this.c = new OfflineAudioContext(channels, length, RATE); this.mix = this.c.createChannelMerger(channels); this.mix.connect(bass.boost ? this.boosted() : this.c.destination); }
  boosted() { const f = this.c.createBiquadFilter(); f.type = 'lowshelf'; f.frequency.value = 150; f.gain.value = bass.boost; f.channelInterpretation = 'discrete'; f.connect(this.c.destination); return f; }
  play(buffer, when = 0) { const s = this.c.createBufferSource(); s.buffer = buffer; s.start(when / RATE); used.tape++; return s; }
  echo(from, room) { const v = this.c.createConvolver(); v.normalize = false; v.buffer = room; from.connect(v); used.echo++; return v; }
  volume(from, much) { const g = this.c.createGain(); if (typeof much === 'number') g.gain.value = much; else { g.gain.value = 0; much.connect(g.gain); } from.connect(g); used.volume++; return g; }
  bend(from, reach, name, f) { const w = this.c.createWaveShaper(); w.curve = curve(name, f); this.volume(from, 1 / reach).connect(w); used.distortion++; return w; } // reach: the largest number the curve is drawn for
  late(from, samples) { const d = this.c.createDelay(Math.max(1, (samples + 1) / RATE)); d.delayTime.value = samples / RATE; from.connect(d); return d; }
  out(node, channel) { node.connect(this.mix, 0, channel); }
  async record() { const b = await this.c.startRendering(); return Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i)); }
  // 1 / sqrt(average of the squares), held as long as the sound itself, and then applied to it. Comes out n samples late.
  even(x, weight, n) {
    const power = this.echo(this.volume(x(), x()), ones(n));                                    // at sample n-1 the whole sum is there
    const once = this.volume(power, this.play(sound([1]), n - 1));
    const scale = this.bend(this.echo(once, ones(n + 1)), n * NORM, 'norm', (u) => (u <= 0 ? 0 : 1 / Math.sqrt(u * NORM + 1e-5)));
    return this.volume(this.volume(this.late(x(), n), scale), this.play(weight, n));
  }
}
const NORM = 64;  // no layer's average square gets louder than this (checked by the page's test)

// 1/x from 2^-12 to 2^48 is too wide for one curve, so sixteen curves share it and fade into each other.
const BAND = 4;
const fade = (l) => (l <= -1 || l >= 1 ? 0 : Math.cos(l * Math.PI / 2) ** 2);
function inverse(s, x) {
  const sum = s.c.createGain();
  for (let k = -3; k <= 12; k++) { const mid = 2 ** (k * BAND), top = 2 ** BAND; s.volume(s.bend(x, mid * top, 'inverse', (u) => (u <= 0 ? 0 : fade(Math.log2(u * top) / BAND) / (u * top))), 1 / mid).connect(sum); }
  return sum;
}

export class Echo {
  constructor(model, heard = () => {}) {
    this.m = model; this.heard = heard; this.t = 0;
    this.keys = Array.from({ length: model.layers }, () => []); this.values = Array.from({ length: model.layers }, () => []);
  }

  // where a piece stands in the story: two notes per pair of numbers
  place(n) {
    const c = new Float32Array(n), s = new Float32Array(n), { head } = this.m;
    for (let i = 0; i < n; i += 2) { const a = this.t / 10000 ** ((i % head) / head); c[i] = c[i + 1] = Math.cos(a); s[i] = -Math.sin(a); s[i + 1] = Math.sin(a); }
    return [sound(c), sound(s)];
  }
  turned(s, x) {
    const n = x.length, [c, si] = this.place(n), swapped = Float32Array.from(x, (_, i) => x[i ^ 1]), sum = s.c.createGain();
    s.volume(s.play(sound(x)), s.play(c)).connect(sum); s.volume(s.play(sound(swapped)), s.play(si)).connect(sum);
    return sum;
  }

  // Reads one piece of a word and answers with how loud every possible next piece is.
  async listen(id) {
    const { m, t } = this, { dim, hidden, heads, kvHeads, head, kv } = m;
    let parts = [m.table.slice(id * dim, id * dim + dim)];                                       // x is the sum of these
    const x = (s) => () => { const g = s.c.createGain(); parts.forEach((p) => s.play(sound(p)).connect(g)); return g; };
    const settle = async () => { const s = new Studio(1, dim); s.out(x(s)(), 0); parts = [(await s.record())[0]]; };

    for (let l = 0; l < m.layers; l++) {
      // look back at the story so far
      let s = new Studio(3, dim + dim * dim + dim), n = s.even(x(s), m.norm1[l], dim);
      [m.ask, m.key, m.value].forEach((w, i) => s.out(s.echo(n, w[l]), i));
      let r = await s.record(); this.heard(r[0], 0, l);
      const first = dim + dim - 1, q0 = every(r[0], dim, first, dim), k0 = every(r[1], dim, first, kv), v = every(r[2], dim, first, kv);
      s = new Studio(2, dim); s.out(this.turned(s, q0), 0); s.out(this.turned(s, k0), 1);
      const [q, kLong] = await s.record(); this.keys[l].push(kLong.slice(0, kv)); this.values[l].push(v);

      const T = t + 1, K = this.keys[l], V = this.values[l], of = (h) => Math.floor(h * kvHeads / heads) * head;
      s = new Studio(heads, T * head + head);
      for (let h = 0; h < heads; h++) {                                                           // its memory is the echo
        const room = new Float32Array(T * head); for (let j = 0; j < T; j++) for (let i = 0; i < head; i++) room[j * head + head - 1 - i] = K[j][of(h) + i];
        const like = s.volume(s.echo(s.play(sound(q.subarray(h * head, h * head + head))), sound(room)), 1 / Math.sqrt(head));
        s.out(s.bend(like, 40, 'exp', (u) => Math.exp(u * 40)), h);
      }
      const like = (await s.record()).map((c) => every(c, head, head - 1, T));

      s = new Studio(heads, T + T * head + T);
      for (let h = 0; h < heads; h++) {
        const room = new Float32Array(T * head); for (let i = 0; i < head; i++) for (let j = 0; j < T; j++) room[i * T + T - 1 - j] = V[j][of(h) + i];
        const once = s.volume(s.echo(s.play(sound(like[h])), ones(T)), s.play(sound([1]), T - 1));
        s.out(s.echo(s.volume(s.play(sound(like[h]), T), inverse(s, s.echo(once, ones(T + 1)))), sound(room)), h);
      }
      const seen = new Float32Array(dim); (await s.record()).forEach((c, h) => seen.set(every(c, T, T + T - 1, head), h * head));
      s = new Studio(1, dim * dim + dim); s.out(s.echo(s.play(sound(seen)), m.out[l]), 0);
      r = await s.record(); this.heard(r[0], 1, l); parts.push(every(r[0], dim, dim - 1, dim));

      // think about it
      s = new Studio(2, dim + hidden * dim + dim); n = s.even(x(s), m.norm2[l], dim);
      s.out(s.echo(n, m.gate[l]), 0); s.out(s.echo(n, m.up[l]), 1);
      r = await s.record(); this.heard(r[0], 2, l);
      const g = sound(every(r[0], dim, first, hidden)), u = sound(every(r[1], dim, first, hidden));
      s = new Studio(1, dim * hidden + hidden); s.out(s.echo(s.volume(s.bend(s.play(g), 64, 'gate', (z) => z * 64 / (1 + Math.exp(-z * 64))), s.play(u)), m.down[l]), 0);
      r = await s.record(); this.heard(r[0], 3, l); parts.push(every(r[0], hidden, hidden - 1, dim));
      await settle();
    }
    const s = new Studio(1, dim + m.vocab * dim + dim); s.out(s.echo(s.even(x(s), m.norm3, dim), m.words), 0);
    const r = await s.record(); this.heard(r[0], 4, m.layers); this.t++;
    return every(r[0], dim, dim + dim - 1, m.vocab);
  }
}

export const loudest = (scores) => scores.indexOf(Math.max(...scores));
