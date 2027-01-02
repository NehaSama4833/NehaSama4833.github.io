import { BEATS, CIRCLE, caught, circles } from './glow.js';
import { fresh, paint, tell } from './night.js';
import Worker from './worker.js?worker';

const $ = (id) => document.getElementById(id), LENGTH = 170, stage = $('stage'), still = matchMedia('(prefers-reduced-motion: reduce)');
let state = fresh(), forest = null, files = null, busy = false, utf; const clock = () => performance.now() / 1000;
const load = async () => { const get = async (f) => { const r = await fetch(f); if (!r.ok) throw new Error(f); return r.arrayBuffer(); }; const [model, list] = await Promise.all([get('/sound/model.bin'), get('/sound/words.bin')]), view = new DataView(list), words = []; for (let at = 4; at < list.byteLength;) { const n = view.getInt32(at + 4, true); words.push(new Uint8Array(list, at + 8, n)); at += 8 + n; } return { model, words }; };
const bytes = (i) => { const hex = /^<0x(..)>$/.exec(new TextDecoder().decode(files.words[i])); return hex ? Uint8Array.of(parseInt(hex[1], 16)) : files.words[i]; };
const done = (text) => { busy = false; $('go').textContent = 'Let them think'; $('say').textContent = text; };

$('go').onclick = async () => {
  if (busy) { forest?.postMessage({ length: 0 }); done(state.words.map((w) => w.text).join('').trim()); return; }
  busy = true; $('go').textContent = 'Stop'; $('say').textContent = ''; state = fresh(); utf = new TextDecoder();
  try {
    files ??= await load(); if (!busy) return;
    forest ??= new Worker(); forest.postMessage({ caught: caught.who });
    forest.onmessage = ({ data }) => { if (!busy) return; if (data.error) { console.error(data.error); done("This browser can't do it, sorry. Try the newest Chrome."); } else if (data.end) done(state.words.map((w) => w.text).join('').trim()); else if (data.film) tell(state, data, clock()); else if (data.word) tell(state, { ...data, word: utf.decode(bytes(data.word), { stream: true }) }, clock()); };
    forest.postMessage({ model: files.model, length: LENGTH });
  } catch (e) { console.error(e); done("The model didn't load. Please try again."); }
};

$('jar').onclick = () => { caught.who = caught.who < 0 ? 7 : -1; forest?.postMessage({ caught: caught.who }); $('jar').textContent = caught.who < 0 ? 'Catch one firefly' : 'Let it go'; $('jar').setAttribute('aria-pressed', String(caught.who >= 0)); $('hint').textContent = caught.who < 0 ? HINT : 'The one that carries the 1 is in a jar, in every circle. Now they add wrong, and the story breaks.'; };
const HINT = $('hint').textContent;

// one circle, big and slow: what the blinks mean
const NAMES = ['first number', 'second number', 'only the first', 'only the second', 'first was here', 'exactly one', 'both', 'carry', 'one, no carry', 'carry, no one', 'carry was here', 'the answer', 'carry goes on', 'both waits', 'both goes on'];
const small = $('one'); let film = null, began = 0, sum = [0, 0], answer = new Int32Array(32);
function add() {
  const a = Math.min(255, Math.max(0, Math.round(Number($('a').value) || 0))), b = Math.min(255, Math.max(0, Math.round(Number($('b').value) || 0))), bits = (v) => Int32Array.from({ length: 32 }, (_, i) => (v >> i) & 1); $('a').value = a; $('b').value = b;
  film = new Int32Array(BEATS * CIRCLE); circles(bits(a), bits(b), 0, answer, film); sum = [a, b]; began = clock(); $('told').textContent = '';
}
$('sum').onsubmit = (e) => { e.preventDefault(); add(); };
const STEPS = 31;                                                    // nine bits are enough here
function close(now) {
  const p = small.getContext('2d'), W = 560, H = 430, k = small.width / W; p.setTransform(k, 0, 0, k, 0, 0); p.clearRect(0, 0, W, H); p.font = '400 20px "Instrument Serif", Georgia, serif'; p.textBaseline = 'middle';
  const t = film ? Math.min(STEPS, Math.floor((now - began) * 4)) : -1;
  for (let i = 0; i < CIRCLE; i++) {
    const a = (i / CIRCLE) * Math.PI * 2 - 1.9, x = W / 2 + Math.cos(a) * 138, y = 170 + Math.sin(a) * 122, on = t >= 0 && t < STEPS && film[t * CIRCLE + i] & 1;
    if (on) { const g = p.createRadialGradient(x, y, 0, x, y, 34); g.addColorStop(0, '#e6ff6ad0'); g.addColorStop(1, '#b6ec3a00'); p.fillStyle = g; p.beginPath(); p.arc(x, y, 34, 0, 7); p.fill(); }
    p.fillStyle = on ? '#fffde0' : '#3d6a62'; p.beginPath(); p.arc(x, y, on ? 7 : 5, 0, 7); p.fill(); p.textAlign = Math.abs(Math.cos(a)) < 0.25 ? 'center' : Math.cos(a) > 0 ? 'left' : 'right'; p.fillStyle = on ? '#f4f1d0' : '#8fb5ad'; const side = p.textAlign === 'center' ? 0 : p.textAlign === 'left' ? 16 : -16; p.fillText(NAMES[i], x + side, y + (side ? 0 : Math.sign(Math.sin(a)) * 22));
  }
  const seen = Math.max(0, Math.min(9, Math.floor((t - 1) / 3))); p.textAlign = 'left';
  [['first', sum[0], 9], ['second', sum[1], 9], ['answer', sum[0] + sum[1], seen]].forEach(([name, v, n], r) => { const y = 346 + r * 30; p.fillStyle = '#8fb5ad'; p.fillText(name, 92, y); for (let i = 0; i < 9; i++) { const on = film && i < n && ((r === 2 ? answer[i] & 1 : v >> i & 1)); p.fillStyle = on ? '#e6ff6a' : '#24504b'; p.beginPath(); p.arc(390 - i * 27, y, on ? 7 : 4, 0, 7); p.fill(); } p.fillStyle = '#f4f1d0'; let shown = 0; for (let i = 0; i < n; i++) shown |= (r === 2 ? answer[i] & 1 : v >> i & 1) << i; p.fillText(film ? String(shown) : '', 424, y); });
  if (film && t >= STEPS && !$('told').textContent) { let v = 0; for (let i = 0; i < 9; i++) v |= (answer[i] & 1) << i; $('told').textContent = `${sum[0]} + ${sum[1]} = ${v}`; }
}

const fit = () => { const d = Math.min(devicePixelRatio, 2); stage.style.aspectRatio = innerWidth < 700 ? '480 / 850' : '16 / 9'; stage.width = stage.clientWidth * d; stage.height = stage.clientHeight * d; small.width = small.clientWidth * d; small.height = small.clientWidth * d * 430 / 560; };
addEventListener('resize', fit); fit(); document.fonts.load('40px "Instrument Serif"').then(add, add);
const some = () => Int32Array.from({ length: 32 }, () => (Math.random() * 2 ** 32) | 0);
function practise() { if (busy || state.words.length || state.next) return; const f = new Int32Array(BEATS * CIRCLE); circles(some(), some(), 0, new Int32Array(32), f); tell(state, { film: f }, clock()); }  // until somebody presses the button they add random numbers
let painted = 0; (function frame(now = 0) { const wait = still.matches ? 400 : 28; if (now - painted > wait) { painted = now; practise(); if (stage.getBoundingClientRect().bottom > 0) paint(stage, state, clock()); close(clock()); } requestAnimationFrame(frame); })();
