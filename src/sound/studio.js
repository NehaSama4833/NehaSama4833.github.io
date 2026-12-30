// The picture. It only shows numbers that really came out of the audio engine.
const PINK = '#ff3d9a', CYAN = '#35e0ff', LIME = '#c8ff4d', DIM = '#6d7689', FAINT = '#1b2030', INK = '#f3f6ff', MONO = '"JetBrains Mono", "Cascadia Mono", Consolas, monospace';
export const PARTS = ['listen to the word', 'look back at the story', 'think', 'have an idea', 'pick the next word'];
const EFFECTS = [['tape', 'play a recording'], ['volume', 'number × number'], ['echo', 'the model itself'], ['distortion', 'the hard curves']];

export const fresh = (length) => ({ text: '', last: '', n: 0, length, time: 0, tape: null, before: [], part: 0, layer: 0, counts: { tape: 0, volume: 0, echo: 0, distortion: 0 }, lit: { tape: -9, volume: -9, echo: -9, distortion: -9 }, memory: [], scores: null, top: [], won: -9, layers: 5 });

// one thing happened: { time, tape, part, layer, counts } or { time, word, scores, top, keys }
export function hear(s, e) {
  s.time = e.time;
  if (e.tape) {
    if (s.tape) s.before = [s.tape, ...s.before].slice(0, 3);
    s.tape = e.tape; s.part = e.part; s.layer = e.layer; s.when = e.time;
    for (const k in e.counts) { if (e.counts[k] > s.counts[k]) s.lit[k] = e.time; s.counts[k] = e.counts[k]; }
  } else { s.text += s.last; s.last = e.word; s.n++; s.scores = e.scores; s.top = e.top; s.won = e.time; s.memory.push(e.keys); }
}

const wrap = (p, text, width) => { const lines = ['']; for (const w of text.split(/(?<= )|(?=\n)/)) { if (w.startsWith('\n') || p.measureText(lines.at(-1) + w.trimEnd()).width > width) lines.push(''); lines[lines.length - 1] += w.replace('\n', ''); } return lines; };
const glow = (now, at, long = 0.35) => Math.max(0, 1 - (now - at) / long);
const shapes = new WeakMap();                // a long sound becomes 700 points, worked out once
function shape(tape) {
  const n = 700, step = tape.length / n, points = new Float32Array(n); let top = 1e-9;
  for (let i = 0; i < n; i++) { let best = 0; for (let j = Math.floor(i * step); j < Math.floor((i + 1) * step); j++) if (Math.abs(tape[j]) > Math.abs(best)) best = tape[j]; points[i] = best; top = Math.max(top, Math.abs(best)); }
  for (let i = 0; i < n; i++) points[i] = Math.sign(points[i]) * (Math.abs(points[i]) / top) ** 0.75;
  shapes.set(tape, points); return points;
}
function wave(p, tape, x, y, w, h, colour, alpha, wide) {
  const points = shapes.get(tape) ?? shape(tape); p.beginPath(); points.forEach((v, i) => p.lineTo(x + (i / (points.length - 1)) * w, y - v * h / 2));
  p.strokeStyle = colour; p.globalAlpha = alpha; p.lineWidth = wide; p.stroke(); p.globalAlpha = 1;
}
const label = (p, text, x, y, size = 14, colour = DIM, bold = 400, align = 'left') => { p.font = `${bold} ${size}px ${MONO}`; p.fillStyle = colour; p.textAlign = align; p.fillText(text, x, y); };

let film = null, drawn = 0, owner = null;    // the memory only grows, so it is painted once per word and kept
function memory(p, s, x, y, w, rowH) {
  const cell = w / s.length;
  if (owner !== s) { owner = s; drawn = 0; film = Object.assign(document.createElement('canvas'), { width: Math.round(w * 2), height: Math.round(rowH * s.layers * 2) }); const f = film.getContext('2d'); f.fillStyle = FAINT; for (let l = 0; l < s.layers; l++) for (let i = 0; i < s.length; i++) f.fillRect(i * cell * 2, l * rowH * 2, (cell - 1.5) * 2, (rowH - 5) * 2); }
  const f = film.getContext('2d');
  for (; drawn < s.memory.length; drawn++) s.memory[drawn].forEach((keys, l) => { let top = 1e-9; for (const v of keys) top = Math.max(top, Math.abs(v)); for (let i = 0; i < 32; i++) { const v = keys[i] / top; f.fillStyle = v > 0 ? PINK : CYAN; f.globalAlpha = Math.min(1, 0.08 + Math.abs(v) ** 1.2); const a = (cell - 1.5) / 2, b = (rowH - 5) / 16; f.fillRect((drawn * cell + (i % 2) * a) * 2, (l * rowH + (i >> 1) * b) * 2, a * 2 + 0.5, b * 2 + 0.5); } });
  p.drawImage(film, x, y, w, rowH * s.layers);
}

export function paint(canvas, s, now) {
  const p = canvas.getContext('2d'), tall = canvas.height > canvas.width, W = tall ? 480 : 1280, H = W * canvas.height / canvas.width, k = canvas.width / W, M = tall ? 18 : 40, wide = W - 2 * M;
  p.setTransform(k, 0, 0, k, 0, 0); p.fillStyle = '#05070d'; p.fillRect(0, 0, W, H); p.textBaseline = 'alphabetic'; p.lineJoin = 'round';

  // the story
  const size = tall ? 21 : 32, room = tall ? wide : 850, rows = tall ? 4 : 3, high = size * 1.42; p.font = `400 ${size}px ${MONO}`;
  const all = wrap(p, (s.text + s.last).trimStart(), room), lines = all.slice(-rows), top = (tall ? 96 : 40) + size; let x = M, y = top;
  lines.forEach((line, i) => { const end = i === lines.length - 1, mark = end ? Math.max(0, line.length - s.last.trimStart().length) : line.length; x = M; y = top + i * high; label(p, line.slice(0, mark), x, y, size, INK); x += p.measureText(line.slice(0, mark)).width; if (end) { label(p, line.slice(mark), x, y, size, LIME, 700); x += p.measureText(line.slice(mark)).width; } });
  if (now % 1 < 0.6 || glow(now, s.won)) { p.fillStyle = LIME; p.fillRect(x + 4, y - size * 0.82, size * 0.55, size); }

  // the clock
  [['real time', `${now.toFixed(1)}s`], ['tokens', `${s.n}/${s.length}`], ['per second', s.n ? (s.n / Math.max(s.won, 0.01)).toFixed(1) : '0.0']].forEach(([a, b], i) => { const cx = tall ? M + i * wide / 3 : 930 + i * 112; label(p, a, cx, tall ? 28 : 56, 13); label(p, b, cx, tall ? 58 : 90, tall ? 26 : 25, INK, 700); });

  // the scope
  const sy = tall ? 250 : 196, sh = tall ? 150 : 196; p.strokeStyle = FAINT; p.lineWidth = 1; for (let i = 0; i <= 12; i++) { const gx = M + i * wide / 12; p.beginPath(); p.moveTo(gx, sy); p.lineTo(gx, sy + sh); p.stroke(); } for (let i = 0; i <= 4; i++) { p.beginPath(); p.moveTo(M, sy + i * sh / 4); p.lineTo(M + wide, sy + i * sh / 4); p.stroke(); }
  p.globalCompositeOperation = 'lighter'; s.before.forEach((t, i) => wave(p, t, M, sy + sh / 2, wide, sh, CYAN, 0.2 - i * 0.06, 1));
  if (s.tape) { wave(p, s.tape, M, sy + sh / 2, wide, sh, PINK, 0.22, 7); wave(p, s.tape, M, sy + sh / 2, wide, sh, PINK, 0.95, 1.5); } p.globalCompositeOperation = 'source-over';
  label(p, s.tape ? `${s.layer < s.layers ? `layer ${s.layer + 1} of ${s.layers}  ` : ''}${PARTS[s.part]}` : 'silence', M, sy + sh + 24, 15, INK, 700);

  // the effects
  const ey = sy + sh + 46, left = tall ? wide : 760, bw = (left - 3 * (tall ? 8 : 34)) / 4, bh = tall ? 62 : 74;
  EFFECTS.forEach(([name, what], i) => { const bx = M + i * (bw + (tall ? 8 : 34)), g = glow(now, s.lit[name], 0.14), c = i % 2 ? CYAN : PINK; p.fillStyle = c; p.globalAlpha = 0.05 + 0.3 * g; p.beginPath(); p.roundRect(bx, ey, bw, bh, 8); p.fill(); p.globalAlpha = 0.35 + 0.65 * g; p.strokeStyle = c; p.lineWidth = 1.5 + g; p.stroke(); p.globalAlpha = 1;
    label(p, name, bx + bw / 2, ey + (tall ? 22 : 24), tall ? 13 : 16, INK, 700, 'center'); label(p, s.counts[name].toLocaleString('en-US'), bx + bw / 2, ey + (tall ? 48 : 50), tall ? 17 : 20, c, 700, 'center'); if (!tall) { label(p, what, bx + bw / 2, ey + bh + 18, 12, DIM, 400, 'center'); if (i < 3) label(p, '→', bx + bw + 17, ey + 44, 18, DIM, 400, 'center'); } });

  // the memory
  const my = ey + bh + (tall ? 30 : 48), rowH = tall ? 24 : (H - my - 22) / 5; label(p, 'memory: recorded tape, one stripe per token, one row per layer', M, my - 8, tall ? 12 : 13); memory(p, s, M, my, left, rowH);

  // the loudest word wins
  const qx = tall ? M : 850, qw = tall ? wide : W - M - 850, qy = tall ? my + 5 * rowH + 34 : ey, bars = tall ? 80 : 118; label(p, 'how loud is every possible next word', qx, qy - 8, tall ? 12 : 13);
  if (s.scores) { let lo = Infinity, hi = -Infinity, win = 0; s.scores.forEach((v, i) => { lo = Math.min(lo, v); if (v > hi) { hi = v; win = i; } }); const n = s.scores.length; s.scores.forEach((v, i) => { const t = ((v - lo) / (hi - lo)) ** 2.2 * bars; p.fillStyle = i === win ? LIME : CYAN; p.globalAlpha = i === win ? 1 : 0.55; p.fillRect(qx + i * qw / n, qy + bars - t, i === win ? 3 : Math.max(0.6, qw / n - 0.2), t); }); p.globalAlpha = 1; }
  const lh = tall ? 24 : (H - 22 - qy - bars - 24) / 5; s.top.slice(0, tall ? 4 : 5).forEach(([word, much], i) => { const ly = qy + bars + 28 + i * lh; label(p, JSON.stringify(word), qx, ly, 15, i ? DIM : LIME, i ? 400 : 700); p.fillStyle = i ? '#2a3350' : LIME; p.fillRect(qx + 130, ly - 11, Math.max(2, (qw - 195) * much), 12); label(p, `${Math.round(much * 100)}%`, qx + qw, ly, 14, i ? DIM : INK, 400, 'right'); });
}
