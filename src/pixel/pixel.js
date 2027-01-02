// An LLM inside one pixel.
//
// There is one drawing surface here, and it is 1 x 1. Every calculation is light falling on that pixel:
//   plus       one colour on top of another                                 blending ONE, ONE
//   times      a colour that is partly see-through                          blending SRC_ALPHA
//   largest    only the brightest colour stays                              blending MAX
// Red, green and blue are three sums at once. When a sum is done, its colour is copied to a strip of film and the
// pixel is wiped. The film is the model's memory. Only the curves (e^x, 1/x, 1/sqrt, sine) are worked out by the
// small program that picks the next colour. JavaScript decides what gets painted and picks the brightest word.
const WIDE = 1024, TALL = 512, KEPT = 400;                            // the film: the first rows are for this word, the rest is kept
export const dirt = { much: 0 };                                     // the colour of a "clean" pixel. Anything but black breaks it

const TOOLS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D film, book; uniform int a, b, c, d, n; uniform float t; out vec4 paint;
float seen(int i) { int p = i / 3; return texelFetch(film, ivec2(p % ${WIDE}, p / ${WIDE}), 0)[i - p * 3]; }
vec3 three(int i) { return vec3(seen(i), seen(i + 1), seen(i + 2)); }
vec3 page(int i) { return texelFetch(book, ivec2(i % ${WIDE}, i / ${WIDE}), 0).rgb; }
float turn(int row, int col, int head) { if (row / 2 != col / 2) return 0.; float w = t / pow(10000., float((row / 2 * 2) % head) / float(head)); return row == col ? cos(w) : row > col ? sin(w) : -sin(w); }
void main() { int i = gl_VertexID; gl_Position = vec4(0, 0, 0, 1); gl_PointSize = 1.; `;
const PAINTS = {
  times: 'paint = vec4(page(a + i), seen(b + i));',                                       // three rows of the model, through one number
  copy: 'paint = vec4(three(a), 1);',
  word: 'for (int k = 0; k < 3; k++) paint[k] = page(a + b + k)[c]; paint.a = 1.;',         // one row of the word table
  weight: 'paint = vec4(page(a), 1);',
  square: 'float x = seen(a + i); paint = vec4(x, x, x, x);',
  even: 'paint = vec4(vec3(1. / sqrt(seen(a) / float(n) + 1e-5)), 1);',
  spin: 'int col = b - 1 + i; paint = col < 0 || col >= n ? vec4(0) : vec4(turn(b, col, c), turn(b + 1, col, c), turn(b + 2, col, c), seen(a + col));',
  like: 'paint = vec4(seen(a + i), seen(a + n + i), seen(a + 2 * n + i), seen(b + i));',     // one question, three old words
  top: 'paint = vec4(vec3(seen(a + i)), 1);',
  sum: 'paint = vec4(vec3(exp((seen(a + i) - seen(b)) * t)), 1);',
  look: 'paint = vec4(three(c + i * n + d), exp((seen(a + i) - seen(b)) * t));',
  share: 'paint = vec4(vec3(1. / seen(a)), 1);',
  gate: 'vec3 z = three(a); paint = vec4(z / (1. + exp(-z)), 1);',
};

export class Pixel {
  constructor(file, canvas = new OffscreenCanvas(1, 1), exact = true) {
    const g = this.g = canvas.getContext('webgl2', { antialias: false }); if (!g) throw new Error('no WebGL 2');
    this.exact = exact && !!(g.getExtension('EXT_color_buffer_float') && g.getExtension('EXT_float_blend')); if (!this.exact && !g.getExtension('EXT_color_buffer_half_float') && !g.getExtension('EXT_color_buffer_float')) throw new Error('no colours that are exact enough');
    const depth = this.exact ? g.RGBA32F : g.RGBA16F, sheet = (w, h, kind, unit) => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, kind, w, h); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST); return t; };
    const surface = (t) => { const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); return f; };
    const one = sheet(1, 1, depth, 2); this.film = sheet(WIDE, TALL, depth, 0); this.reader = surface(this.film); this.one = surface(one);   // this.one is the pixel
    if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) throw new Error('no colours that are exact enough');
    this.paints = Object.fromEntries(Object.entries(PAINTS).map(([name, body]) => {
      const p = g.createProgram(); for (const [kind, text] of [[g.VERTEX_SHADER, `${TOOLS}${body} }`], [g.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; in vec4 paint; out vec4 pixel; void main() { pixel = paint; }']]) { const s = g.createShader(kind); g.shaderSource(s, text); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(`${name}: ${g.getShaderInfoLog(s)}`); g.attachShader(p, s); }
      g.linkProgram(p); g.useProgram(p); g.uniform1i(g.getUniformLocation(p, 'film'), 0); g.uniform1i(g.getUniformLocation(p, 'book'), 1);
      return [name, { p, at: Object.fromEntries(['a', 'b', 'c', 'd', 'n', 't'].map((u) => [u, g.getUniformLocation(p, u)])) }];
    }));
    this.open(file, sheet); g.viewport(0, 0, 1, 1); g.enable(g.BLEND); this.bind(); this.t = 0;
  }
  bind() { const g = this.g; g.bindFramebuffer(g.FRAMEBUFFER, this.one); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.film); }

  // the book: the model itself, three rows in one line, because a colour has three numbers
  open(file, sheet) {
    const g = this.g, [dim, hidden, layers, heads, kvHeads, vocab] = new Int32Array(file, 0, 7), all = new Float32Array(file, 28), head = dim / heads, kv = head * kvHeads, pages = []; let at = 0, free = 0;
    const take = (n) => all.subarray(at, at += n), write = (rows, cols) => { const w = take(rows * cols), lines = Math.ceil(rows / 3), out = new Float32Array(lines * cols * 4), where = free; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out[(Math.floor(r / 3) * cols + c) * 4 + r % 3] = w[r * cols + c]; pages.push(out); free += lines * cols; return { at: where, rows, cols }; };
    const many = (rows, cols) => Array.from({ length: layers }, () => write(rows, cols)), m = this.m = { dim, hidden, layers, heads, kvHeads, vocab, head, kv };
    m.words = write(vocab, dim); m.norm1 = many(dim, 1); m.ask = many(dim, dim); m.key = many(kv, dim); m.value = many(kv, dim); m.out = many(dim, dim); m.norm2 = many(dim, 1); m.gate = many(hidden, dim); m.down = many(dim, hidden); m.up = many(hidden, dim); m.norm3 = write(dim, 1);
    const high = Math.ceil(free / WIDE), book = new Float32Array(WIDE * high * 4); let to = 0; for (const p of pages) { book.set(p, to); to += p.length; }
    sheet(WIDE, high, g.RGBA32F, 1); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, WIDE, high, g.RGBA, g.FLOAT, book);
    this.step = Math.ceil(kv / 3) * 3; this.room = Math.floor((TALL - KEPT) * WIDE * 3 / (layers * 2 * this.step)); // how many words fit on the kept film
  }

  // ---- painting ----
  wipe() { const g = this.g; g.clearColor(dirt.much, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); this.colours++; }
  on(name, count, how, v) {                                           // count colours fall on the pixel, one after the other
    const g = this.g, { p, at } = this.paints[name]; if (this.now !== p) { g.useProgram(p); this.now = p; }
    for (const k in v) if (k === 't') g.uniform1f(at.t, v.t); else g.uniform1i(at[k], v[k]);
    if (this.how !== how) { this.how = how; g.blendEquation(how === 'max' ? g.MAX : g.FUNC_ADD); g.blendFuncSeparate(...{ times: [g.SRC_ALPHA, g.ONE], plus: [g.ONE, g.ONE], scale: [g.ZERO, g.SRC_COLOR], max: [g.ONE, g.ONE] }[how], g.ZERO, g.ONE); }
    g.drawArrays(g.POINTS, 0, count); this.colours += count;
  }
  keep(to = this.free) { this.g.copyTexSubImage2D(this.g.TEXTURE_2D, 0, to % WIDE, Math.floor(to / WIDE), 0, 0, 1, 1); if (to === this.free) { this.free++; this.parts.push(this.part); } return to * 3; }
  row(count, paint) { const first = this.free * 3; for (let i = 0; i < count; i += 3) { this.wipe(); paint(i); this.keep(); } return first; }
  mix(w, x, plus) { return this.row(w.rows, (i) => { if (plus !== undefined) this.on('copy', 1, 'plus', { a: plus + i }); this.on('times', w.cols, 'times', { a: w.at + (i / 3) * w.cols, b: x }); }); }
  even(x, w) { const { dim } = this.m; this.wipe(); this.on('square', dim, 'times', { a: x }); const s = this.keep(); return this.row(dim, (i) => { this.on('copy', 1, 'plus', { a: x + i }); this.on('weight', 1, 'scale', { a: w.at + i / 3 }); this.on('even', 1, 'scale', { a: s, n: dim }); }); }

  // Reads one piece of a word. Answers with the score of every possible next piece and the colours the pixel had on the way.
  read(id) {
    const { m, g } = this, { dim, hidden, heads, kvHeads, head, kv } = m, T = this.t + 1, S = this.step; this.free = 0; this.colours = 0; this.parts = []; this.part = 0; this.how = this.now = null;
    const place = (l, kind, j) => (KEPT * WIDE + ((l * 2 + kind) * this.room + j) * (S / 3)) * 3;
    let x = this.row(dim, (i) => this.on('word', 1, 'plus', { a: m.words.at + Math.floor(id / 3) * dim, b: i, c: id % 3 }));
    for (let l = 0; l < m.layers; l++) {
      this.part = 1; let e = this.even(x, m.norm1[l]); const q0 = this.mix(m.ask[l], e), k0 = this.mix(m.key[l], e), v0 = this.mix(m.value[l], e);
      const spin = (v, n, to) => this.row(n, (i) => { this.on('spin', 5, 'times', { a: v, b: i, c: head, n, t: this.t }); if (to !== undefined) this.keep((to + i) / 3); }), q = spin(q0, dim); spin(k0, kv, place(l, 0, this.t));
      this.row(kv, (i) => { this.on('copy', 1, 'plus', { a: v0 + i }); this.keep((place(l, 1, this.t) + i) / 3); });
      this.part = 2; const seen = this.free * 3, parts = [], scale = 1 / Math.sqrt(head);
      for (let h = 0; h < heads; h++) {
        const of = Math.floor(h * kvHeads / heads) * head, like = this.row(T, (j) => this.on('like', head, 'times', { a: place(l, 0, j) + of, b: q + h * head, n: S }));
        this.wipe(); this.on('top', T, 'max', { a: like }); const top = this.keep(); this.wipe(); this.on('sum', T, 'plus', { a: like, b: top, t: scale }); const all = this.keep();
        parts.push({ like, top, all, of });
      }
      const got = this.row(dim, (i) => {                              // a colour can hold the end of one head and the start of the next
        const h = Math.floor(i / head), p = parts[h], inside = i % head; if (inside + 2 < head) { this.on('look', T, 'times', { a: p.like, b: p.top, c: place(l, 1, 0), d: p.of + inside, n: S, t: scale }); this.on('share', 1, 'scale', { a: p.all }); } else this.split(i, parts, place(l, 1, 0), T, scale);
      });
      x = this.mix(m.out[l], got, x);
      this.part = 3; e = this.even(x, m.norm2[l]); const gate = this.mix(m.gate[l], e), up = this.mix(m.up[l], e), open = this.row(hidden, (i) => { this.on('copy', 1, 'plus', { a: up + i }); this.on('gate', 1, 'scale', { a: gate + i }); });
      x = this.mix(m.down[l], open, x);
    }
    this.part = 4; const scores = this.mix(m.words, this.even(x, m.norm3)), rows = Math.ceil(this.free / WIDE), out = new Float32Array(WIDE * rows * 4); this.t++;
    g.bindFramebuffer(g.FRAMEBUFFER, this.reader); g.readPixels(0, 0, WIDE, rows, g.RGBA, g.FLOAT, out); this.bind();
    return { scores: Float32Array.from({ length: m.vocab }, (_, i) => out[(scores / 3 + Math.floor(i / 3)) * 4 + i % 3]), film: out.subarray(0, this.free * 4), parts: Uint8Array.from(this.parts), colours: this.colours };
  }
  split(i, parts, values, T, scale) {                                 // red, green and blue one by one
    const g = this.g, { head } = this.m;
    for (let k = 0; k < 3 && i + k < this.m.dim; k++) { const p = parts[Math.floor((i + k) / head)]; g.colorMask(k === 0, k === 1, k === 2, false); this.on('look', T, 'times', { a: p.like, b: p.top, c: values, d: p.of + (i + k) % head - k, n: this.step, t: scale }); this.on('share', 1, 'scale', { a: p.all }); }
    g.colorMask(true, true, true, true);
  }
}
export const brightest = (scores) => scores.indexOf(Math.max(...scores));
