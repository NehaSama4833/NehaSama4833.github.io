import { fresh, paint, tell } from './lens.js';
import Worker from './worker.js?worker';

const $ = (id) => document.getElementById(id), LENGTH = 170, stage = $('stage'), still = matchMedia('(prefers-reduced-motion: reduce)');
let state = fresh(), brain = null, files = null, busy = false, utf, dirt = 0; const clock = () => performance.now() / 1000;
const load = async () => { const get = async (f) => { const r = await fetch(f); if (!r.ok) throw new Error(f); return r.arrayBuffer(); }; const [model, list] = await Promise.all([get('/sound/model.bin'), get('/sound/words.bin')]), view = new DataView(list), words = []; for (let at = 4; at < list.byteLength;) { const n = view.getInt32(at + 4, true); words.push(new Uint8Array(list, at + 8, n)); at += 8 + n; } return { model, words }; };
const bytes = (i) => { const hex = /^<0x(..)>$/.exec(new TextDecoder().decode(files.words[i])); return hex ? Uint8Array.of(parseInt(hex[1], 16)) : files.words[i]; };
const done = (text) => { busy = false; $('go').textContent = 'Let it think'; $('say').textContent = text; };

$('go').onclick = async () => {
  if (busy) { brain?.postMessage({ length: 0 }); done(state.words.map((w) => w.text).join('').trim()); return; }
  busy = true; $('go').textContent = 'Stop'; $('say').textContent = ''; state = fresh(); utf = new TextDecoder();
  try {
    files ??= await load(); if (!busy) return;
    brain ??= new Worker(); brain.postMessage({ dirt });
    brain.onmessage = ({ data }) => { if (!busy) return; if (data.error) { console.error(data.error); done("This browser can't do it, sorry. Try the newest Chrome on a laptop."); } else if (data.end) done(state.words.map((w) => w.text).join('').trim()); else if (data.word) tell(state, { ...data, word: utf.decode(bytes(data.word), { stream: true }) }, clock()); };
    brain.postMessage({ model: files.model, length: LENGTH });
  } catch (e) { console.error(e); done("The model didn't load. Please try again."); }
};

$('dirt').oninput = () => { dirt = Number($('dirt').value) / 100; $('much').textContent = dirt ? `${$('dirt').value}% red` : 'clean'; brain?.postMessage({ dirt }); };

const fit = () => { const d = Math.min(devicePixelRatio, 2); stage.style.aspectRatio = innerWidth < 700 ? '480 / 850' : '16 / 9'; stage.width = stage.clientWidth * d; stage.height = stage.clientHeight * d; };
addEventListener('resize', fit); fit();
let painted = 0; (function frame(now = 0) { const wait = still.matches ? 400 : 28; if (now - painted > wait) { painted = now; if (stage.getBoundingClientRect().bottom > 0) paint(stage, state, clock()); } requestAnimationFrame(frame); })();
