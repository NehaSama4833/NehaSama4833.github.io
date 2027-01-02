// The picture: the pixel in its real size, the same pixel under a magnifying glass, and all the colours it just had.
const SANS = 'Geist, system-ui, sans-serif', INK = '#ffffff', SOFT = '#9a9aa5', LINE = '#3a3a44', RGB = [[255, 52, 64], [40, 240, 112], [62, 120, 255]];
const PARTS = ['reading the word', 'asking questions', 'looking back at the story', 'thinking', 'picking the next word'];
export const fresh = () => ({ words: [], film: null, parts: null, colours: 0, time: 0, strip: null });
// The pixel's colours can be a hundred times brighter than a screen, and also less than black. This is the gentle version.
function show(film, i) { const v = [film[i * 4], film[i * 4 + 1], film[i * 4 + 2]], top = Math.max(...v.map(Math.abs)) || 1, bright = Math.min(1, Math.log1p(6 * top) / 4.2); return v.map((x) => (Math.abs(x) / top) ** 1.5 * bright * (x < 0 ? 0.5 : 1)); }

export function tell(s, e, now) { s.words.push({ text: e.word, at: now }); s.film = e.film; s.parts = e.parts; s.colours = e.colours; s.time = e.time; s.strip = null; }
function strip(film, across) {
  const n = film.length / 4, rows = Math.ceil(n / across), c = Object.assign(document.createElement('canvas'), { width: across, height: rows }), p = c.getContext('2d'), d = p.createImageData(across, rows);
  for (let i = 0; i < n; i++) { const m = show(film, i); for (let k = 0; k < 3; k++) d.data[i * 4 + k] = Math.min(255, m[0] * RGB[0][k] + m[1] * RGB[1][k] + m[2] * RGB[2][k]); d.data[i * 4 + 3] = 255; }
  p.putImageData(d, 0, 0); return c;
}
const wrap = (p, words, width) => { const out = [[]]; let x = 0; for (const w of words) w.text.split('\n').forEach((t, i) => { if (i) { out.push([]); x = 0; } const one = p.measureText(t).width; if (x && x + one > width + (t.startsWith(' ') ? 0 : 14)) { out.push([]); x = 0; } const text = x ? t : t.trimStart(); out.at(-1).push({ text, x, at: w.at }); x += p.measureText(text).width; }); return out; };

// dot: how many canvas pixels the "real size" pixel gets. 1 on the page, more in a film, because video would swallow it
export function paint(c, s, now, dot = 1) {
  const p = c.getContext('2d'), tall = c.height > c.width, W = tall ? 480 : 1280, H = W * c.height / c.width, k = c.width / W, M = tall ? 20 : 40;
  p.setTransform(k, 0, 0, k, 0, 0); p.fillStyle = '#060608'; p.fillRect(0, 0, W, H); p.textBaseline = 'alphabetic'; p.textAlign = 'left';
  const n = s.film ? s.film.length / 4 : 0, i = n ? Math.floor(now * 24) % n : -1, light = i < 0 ? [0, 0, 0] : show(s.film, i), ACROSS = tall ? 120 : 220;

  // the glass
  const R = tall ? 118 : 218, X = tall ? W / 2 : M + R + 4, Y = tall ? 212 : 266, size = R * 1.02, bar = size / 3;
  const px = tall ? M + 2 : 560, py = tall ? 30 : 62;
  const angle = Math.atan2(Y - py, X - px), far = Math.hypot(X - px, Y - py), open = Math.asin(R / far), reach = Math.sqrt(far * far - R * R);
  p.strokeStyle = LINE; p.lineWidth = 1.2; for (const side of [-1, 1]) { const a = angle + side * open; p.beginPath(); p.moveTo(px + Math.cos(a) * 9, py + Math.sin(a) * 9); p.lineTo(px + Math.cos(a) * reach, py + Math.sin(a) * reach); p.stroke(); }
  p.save(); p.beginPath(); p.arc(X, Y, R, 0, 7); p.clip(); p.fillStyle = '#0b0b0f'; p.fillRect(X - R, Y - R, 2 * R, 2 * R);
  for (const lit of [0, 1]) for (let gy = -1; gy <= 1; gy++) for (let gx = -1; gx <= 1; gx++) for (let q = 0; q < 3; q++) {       // the dark neighbours first, then the light that falls on them
    const mid = !gx && !gy; if (Number(mid) !== lit) continue; const v = mid ? light[q] : 0, [r, g, b] = RGB[q], x = X + gx * size + (q - 1) * bar - bar * 0.36, y = Y + gy * size - size * 0.44, w = bar * 0.72, h = size * 0.88, round = w * 0.24;
    if (v > 0.02) { const glow = p.createRadialGradient(x + w / 2, Y, 0, x + w / 2, Y, R * 0.95); glow.addColorStop(0, `rgba(${r},${g},${b},${v * 0.42})`); glow.addColorStop(1, `rgba(${r},${g},${b},0)`); p.globalCompositeOperation = 'lighter'; p.fillStyle = glow; p.fillRect(X - R, Y - R, 2 * R, 2 * R); p.globalCompositeOperation = 'source-over'; }
    const l = 0.085 + 0.915 * v; p.fillStyle = `rgb(${r * l},${g * l},${b * l})`; p.beginPath(); p.roundRect(x, y, w, h, round); p.fill();
    if (v > 0.1) { const core = p.createLinearGradient(x, 0, x + w, 0); core.addColorStop(0, 'rgba(255,255,255,0)'); core.addColorStop(0.5, `rgba(255,255,255,${v * 0.5})`); core.addColorStop(1, 'rgba(255,255,255,0)'); p.fillStyle = core; p.beginPath(); p.roundRect(x, y, w, h, round); p.fill(); }
  }
  p.restore(); p.strokeStyle = '#d8d8e0'; p.lineWidth = tall ? 2.5 : 3.5; p.beginPath(); p.arc(X, Y, R, 0, 7); p.stroke();

  // the real one
  p.setTransform(1, 0, 0, 1, 0, 0); p.fillStyle = i < 0 ? '#fff' : `rgb(${light.map((v) => 90 + 165 * v)})`; p.fillRect(Math.round(px * k), Math.round(py * k), dot, dot); p.setTransform(k, 0, 0, k, 0, 0);
  p.fillStyle = SOFT; p.font = `400 ${tall ? 14 : 17}px ${SANS}`; p.fillText('← the LLM is in this pixel (actual size)', px + (tall ? 14 : 18), py + (tall ? 5 : 6));

  // the story
  const fs = tall ? 20 : 31, left = tall ? M : px, width = tall ? W - 2 * M : W - M - left, rows = tall ? 6 : 7, high = fs * 1.38, top = tall ? Y + R + 78 : 126; p.font = `400 ${fs}px ${SANS}`; const lines = wrap(p, s.words, width).slice(-rows); let ex = left, ey = top;
  lines.forEach((line, j) => { ey = top + j * high; ex = left; for (const w of line) { const new_ = Math.max(0, 1 - (now - w.at) / 0.5); p.fillStyle = INK; p.globalAlpha = 1; p.fillText(w.text, left + w.x, ey); if (new_) { p.globalAlpha = new_; p.fillStyle = `rgb(${RGB[1]})`; p.fillText(w.text, left + w.x, ey); p.globalAlpha = 1; } ex = left + w.x + p.measureText(w.text).width; } });
  if (now % 1 < 0.6) { p.fillStyle = INK; p.fillRect(ex + 4, ey - fs * 0.76, 2, fs * 0.95); }

  // the film
  const fy = tall ? H - 150 : 566, fh = H - fy - (tall ? 20 : 30), fw = W - 2 * M, cell = fw / ACROSS, room = Math.floor(fh / cell);
  p.fillStyle = '#0d0d12'; p.fillRect(M, fy, fw, room * cell); if (s.film) { s.strip ??= strip(s.film, ACROSS); p.imageSmoothingEnabled = false; const from = Math.max(0, s.strip.height - room), h = Math.min(room, s.strip.height); p.drawImage(s.strip, 0, from, ACROSS, h, M, fy, fw, h * cell); }
  p.font = `400 ${tall ? 14 : 17}px ${SANS}`; p.fillStyle = SOFT; p.fillText(n ? `its ${n.toLocaleString('en-US')} colours for the last piece of a word` : 'every colour it had will be here', M, fy - 12);
  p.textAlign = 'center'; p.fillStyle = INK; p.fillText(i < 0 ? 'waiting' : PARTS[s.parts[i]], X, Y + R + (tall ? 26 : 30)); p.textAlign = 'right'; p.fillStyle = SOFT;
  const speed = s.time ? (s.words.length / s.time).toFixed(1) : '0.0', million = (s.colours / 1e6).toFixed(1);
  if (tall) p.fillText(`${speed} tokens/s`, W - M, fy - 12); else p.fillText(`${speed} tokens per second, ${million} million colours mixed`, W - M, fy - 12); p.textAlign = 'left';
}
