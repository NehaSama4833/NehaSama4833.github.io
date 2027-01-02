// The picture. Every blink in the 32 circles is a blink from a real sum, only slower.
import { CIRCLE } from './glow.js';
const SERIF = '"Instrument Serif", Georgia, serif', INK = '#f4f1d0', SOFT = '#9fc4bd', TAU = Math.PI * 2, SLOW = 18, SHOWN = 66;   // beats per second you can see, and how many. The last beats are nearly always dark
const random = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) });
export const fresh = () => ({ words: [], sums: 0, time: 0, film: null, next: null, began: -99, flying: [] });

// what happened: { film } or { word, sums, time }, at second `now`
const blinks = (film) => film.reduce((n, v) => { for (; v; v &= v - 1) n++; return n; }, 0);
export function tell(s, e, now) { if (e.film) { const much = blinks(e.film); if (!s.next || much > s.much) { s.next = e.film; s.much = much; } } else { s.words.push({ text: e.word, at: now }); s.sums = e.sums; s.time = e.time; } }

function crown(p, r, x, y, size, dark, edge) {                      // the leaves of a tree: clumps, lit by the moon from the upper right
  const clumps = Array.from({ length: 15 }, () => { const a = r() * TAU, d = Math.sqrt(r()); return [x + Math.cos(a) * d * size, y + Math.sin(a) * d * size * 0.62, size * (0.28 + r() * 0.24)]; }).sort((a, b) => a[1] - b[1]);
  for (const [cx, cy, k] of clumps) { p.fillStyle = edge; p.beginPath(); p.ellipse(cx + k * 0.07, cy - k * 0.08, k * 1.02, k * 0.8, 0, 0, TAU); p.fill(); p.fillStyle = dark; p.beginPath(); p.ellipse(cx, cy, k, k * 0.8, 0, 0, TAU); p.fill(); }
}
function tree(p, r, x, foot, high, dark, edge) {
  const lean = (r() - 0.5) * high * 0.12, w = high * 0.035; p.fillStyle = dark; p.beginPath(); p.moveTo(x - w * 1.9, foot); p.quadraticCurveTo(x - w * 0.6, foot - high * 0.16, x + lean - w * 0.55, foot - high * 0.75); p.lineTo(x + lean + w * 0.55, foot - high * 0.75); p.quadraticCurveTo(x + w * 0.7, foot - high * 0.16, x + w * 2.1, foot); p.fill();
  p.strokeStyle = dark; p.lineCap = 'round'; for (const side of [-1, 1, -1]) { const at = foot - high * (0.42 + r() * 0.2); p.lineWidth = w * 0.6; p.beginPath(); p.moveTo(x + lean * 0.6, at); p.quadraticCurveTo(x + side * high * 0.1, at - high * 0.08, x + side * high * 0.2, at - high * 0.2); p.stroke(); }
  crown(p, r, x + lean, foot - high * 0.78, high * 0.3, dark, edge);
}
function scene(W, H, k, tall) {
  const c = canvas(W * k, H * k), p = c.getContext('2d'), r = random(11), ground = H * (tall ? 0.45 : 0.56); p.scale(k, k);
  const sky = p.createLinearGradient(0, 0, 0, ground); [[0, '#04121f'], [0.55, '#0a2c3b'], [1, '#1f5f62']].forEach(([a, b]) => sky.addColorStop(a, b)); p.fillStyle = sky; p.fillRect(0, 0, W, H);
  for (let i = 0; i < 130; i++) { p.globalAlpha = 0.15 + r() * 0.5; p.fillStyle = '#d9f0ea'; p.beginPath(); p.arc(r() * W, r() * ground * 0.75, 0.4 + r() * 0.8, 0, TAU); p.fill(); } p.globalAlpha = 1;
  const mx = W * (tall ? 0.82 : 0.845), my = tall ? 66 : 112, mr = tall ? 27 : 46, halo = p.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 6); halo.addColorStop(0, '#cfeee355'); halo.addColorStop(1, '#cfeee300'); p.fillStyle = halo; p.fillRect(0, 0, W, H);
  p.fillStyle = '#eef3dc'; p.beginPath(); p.arc(mx, my, mr, 0, TAU); p.fill(); p.fillStyle = '#d3dcc6'; for (const [a, b, d] of [[-0.35, -0.2, 0.2], [0.2, 0.3, 0.26], [0.35, -0.4, 0.12], [-0.25, 0.45, 0.1]]) { p.beginPath(); p.arc(mx + a * mr, my + b * mr, d * mr, 0, TAU); p.fill(); }
  const hill = (y, wave, colour, seed) => { p.fillStyle = colour; p.beginPath(); p.moveTo(0, H); for (let x = 0; x <= W; x += 8) p.lineTo(x, y + Math.sin(x / W * 5 + seed) * wave + Math.sin(x / W * 13 + seed * 2) * wave * 0.35); p.lineTo(W, H); p.fill(); };
  hill(ground - H * 0.1, 16, '#1a5257', 1); for (let i = 0; i < (tall ? 9 : 18); i++) tree(p, r, (i + r()) * W / (tall ? 9 : 18), ground - 10, H * (0.14 + r() * 0.07), '#164a50', '#2b6b6b');
  hill(ground - 8, 7, '#0f3a41', 3); for (let i = 0; i < (tall ? 5 : 10); i++) tree(p, r, (i + r() * 0.8) * W / (tall ? 5 : 10), ground + 8, H * (0.2 + r() * 0.08), '#0d343c', '#1f5558');
  const field = p.createLinearGradient(0, ground, 0, H); field.addColorStop(0, '#0e3a3c'); field.addColorStop(1, '#041417'); p.fillStyle = field; p.beginPath(); p.moveTo(0, H); for (let x = 0; x <= W; x += 8) p.lineTo(x, ground + 8 + Math.sin(x / W * 4) * 6); p.lineTo(W, H); p.fill();
  for (let i = 0; i < 900; i++) { const y = ground + 14 + (H - ground) * r() ** 0.8, d = (y - ground) / (H - ground), x = r() * W, h = 4 + d * 13; p.strokeStyle = r() < 0.3 ? '#1c5a50' : '#0b2e30'; p.globalAlpha = 0.55; p.lineWidth = 0.6 + d; p.beginPath(); p.moveTo(x, y); p.quadraticCurveTo(x, y - h * 0.6, x + (r() - 0.5) * h, y - h); p.stroke(); } p.globalAlpha = 1;
  if (!tall) { tree(p, r, W * 0.015, H * 0.99, H * 0.98, '#03100f', '#0f3b3c'); tree(p, r, W * 0.985, H * 1.02, H * 0.84, '#03100f', '#16494a'); }
  for (let i = 0; i < W / 3; i++) { const x = r() * W, h = (10 + r() * 26) * (tall ? 0.7 : 1); p.strokeStyle = '#020b0c'; p.lineWidth = 2; p.beginPath(); p.moveTo(x, H + 2); p.quadraticCurveTo(x, H - h * 0.6, x + (r() - 0.5) * 16, H - h); p.stroke(); }
  return c;
}
let lamp = null;                                                     // one firefly's light, painted once
function light() { const c = canvas(64, 64), p = c.getContext('2d'), g = p.createRadialGradient(32, 32, 0, 32, 32, 32); [[0, '#fffde0ff'], [0.1, '#f6ff9cff'], [0.24, '#d3f84a8c'], [0.55, '#9fdc2c24'], [1, '#9fdc2c00']].forEach(([a, b]) => g.addColorStop(a, b)); p.fillStyle = g; p.fillRect(0, 0, 64, 64); return c; }
const lines = (p, words, width) => { const out = [[]]; let x = 0; for (const w of words) { const parts = w.text.split('\n'); parts.forEach((t, i) => { if (i) { out.push([]); x = 0; } const one = p.measureText(t).width; if (x && t.startsWith(' ') && x + one > width) { out.push([]); x = 0; } const show = x ? t : t.trimStart(); out.at(-1).push({ text: show, x, at: w.at }); x += p.measureText(show).width; }); } return out; };

// one firefly in circle l: where it sits
const seat = (l, i, W, H, tall) => {
  const cols = tall ? 4 : 8, row = Math.floor(l / cols), col = l % cols, d = row / (32 / cols - 1), top = H * (tall ? 0.52 : 0.635), y = top + (tall ? H * 0.43 : H * 0.285) * (tall ? d : d ** 1.15), size = tall ? 32 + d * 12 : 39 + d * 24, spread = tall ? 0.215 + d * 0.025 : 0.094 + d * 0.022;
  const a = (i / CIRCLE) * TAU - 1.9; return [W / 2 + (col - (cols - 1) / 2) * W * spread + Math.cos(a) * size, y + Math.sin(a) * size * (tall ? 0.42 : 0.34), (tall ? 0.72 : 0.8) + d * 0.45];
};

let back = null, key = '';
export function paint(c, s, now) {
  const p = c.getContext('2d'), tall = c.height > c.width, W = tall ? 480 : 1280, H = W * c.height / c.width, k = c.width / W, id = `${c.width}x${c.height}`;
  if (key !== id) { back = scene(W, H, k, tall); key = id; } lamp ??= light();
  p.setTransform(1, 0, 0, 1, 0, 0); p.globalAlpha = 1; p.globalCompositeOperation = 'source-over'; p.drawImage(back, 0, 0); p.setTransform(k, 0, 0, k, 0, 0);

  // the 32 circles
  if (s.next && now - s.began > SHOWN / SLOW) { s.film = s.next; s.next = null; s.began = now; }
  const beat = Math.floor((now - s.began) * SLOW), part = (now - s.began) * SLOW - beat, lit = (l, i, t) => s.film && t >= 0 && t < SHOWN && (s.film[t * CIRCLE + i] >>> l) & 1;
  const glow = (x, y, size) => p.drawImage(lamp, x - size, y - size, size * 2, size * 2);
  p.globalCompositeOperation = 'lighter';
  for (let l = 0; l < 32; l++) for (let i = 0; i < CIRCLE; i++) {
    const [x0, y0, d] = seat(l, i, W, H, tall), x = x0 + Math.sin(now * 1.3 + l * 3 + i) * 1.1, y = y0 + Math.cos(now * 1.7 + l + i * 2) * 1.1;
    const on = lit(l, i, beat) ? 1 : lit(l, i, beat - 1) ? 0.55 * (1 - part * 0.5) : lit(l, i, beat - 2) ? 0.2 * (1 - part) : 0;
    p.globalAlpha = 0.3; glow(x, y, 5.5 * d); if (on) { p.globalAlpha = on; glow(x, y, 21 * d); p.globalAlpha = on * 0.13; p.save(); p.translate(x, y + 9 * d); p.scale(1, 0.35); glow(0, 0, 46 * d); p.restore(); }
  }

  // the story, carried into the sky
  const size = tall ? 27 : 40, left = tall ? 22 : 236, width = tall ? W - 44 : 700, rows = tall ? 6 : 5, high = size * 1.2, top = (tall ? 128 : 74) + size * 0.7; p.font = `400 ${size}px ${SERIF}`; p.textAlign = 'left'; p.textBaseline = 'alphabetic';
  const all = lines(p, s.words, width).slice(-rows); let n = 0;
  all.forEach((line, j) => line.forEach((w) => {
    const age = now - w.at, x = left + w.x, y = top + j * high, wide = p.measureText(w.text).width, r = random(Math.round(w.at * 1000) + n++);
    const there = Math.min(1, Math.max(0, (age - 0.25) / 0.35)), fresh = Math.max(0, 1 - age / 1.6);
    p.globalCompositeOperation = 'source-over'; p.globalAlpha = there; p.fillStyle = INK; p.fillText(w.text, x, y);
    if (fresh) { p.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const from = seat(Math.floor(r() * 32), Math.floor(r() * 15), W, H, tall), to = [x + r() * wide, y - r() * size * 0.55], u = Math.min(1, age / (0.35 + r() * 0.25)), e = 1 - (1 - u) ** 3, bend = Math.sin(u * Math.PI) * (r() - 0.5) * 120; p.globalAlpha = (u < 1 ? 1 : 0.55) * fresh; glow(from[0] + (to[0] - from[0]) * e + bend, from[1] + (to[1] - from[1]) * e, 7 + r() * 7); } }
  }));
  p.globalCompositeOperation = 'source-over'; p.globalAlpha = 1;

  // the numbers
  p.fillStyle = SOFT; p.font = `400 ${tall ? 19 : 22}px ${SERIF}`; const many = s.sums.toLocaleString('en-US'), speed = s.time ? (s.words.length / s.time).toFixed(1) : '0.0';
  if (tall) { p.fillText(`${speed} tokens per second`, left, 40); p.fillText(`${many} sums`, left, 66); } else { p.textAlign = 'right'; const x = W * 0.845 + 46; p.fillText('tokens per second', x, 262); p.fillText('sums made of blinks', x, 342); p.fillStyle = INK; p.font = `400 38px ${SERIF}`; p.fillText(speed, x, 236); p.fillText(many, x, 316); p.textAlign = 'left'; }
}
