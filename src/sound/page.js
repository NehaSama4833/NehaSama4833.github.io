import { readModel, readWords, Echo, bass, loudest, used } from './echo.js';
import { fresh, hear, paint } from './studio.js';

const $ = (id) => document.getElementById(id), LENGTH = 76;
let speakers, end = 0, mute = false, running = 0, model, words, state = fresh(LENGTH), began = 0, stopped = 0;

// a piece of the calculation itself, only made quieter, so nobody's ears suffer
function play(tape) {
  if (mute || !speakers || end > speakers.currentTime + 0.6) return;
  let top = 1e-9; for (const v of tape) top = Math.max(top, Math.abs(v));
  const b = new AudioBuffer({ length: tape.length, sampleRate: 48000 }), s = speakers.createBufferSource(), g = speakers.createGain(); b.copyToChannel(tape, 0); g.gain.value = 0.1 / top; s.buffer = b; s.connect(g).connect(speakers.destination);
  end = Math.max(end, speakers.currentTime); s.start(end); end += tape.length / 48000;
}

const load = async () => { const get = async (f) => { const r = await fetch(f); if (!r.ok) throw new Error(f); return r.arrayBuffer(); }; [model, words] = [readModel(await get('/sound/model.bin')), readWords(await get('/sound/words.bin'))]; };
async function think(tell, length = LENGTH, go = () => true) {
  if (!model) await load();
  Object.keys(used).forEach((k) => { used[k] = 0; });
  const t0 = performance.now(), time = () => (performance.now() - t0) / 1000, utf = new TextDecoder(); let id = 1;
  const bytes = (i) => { const hex = /^<0x(..)>$/.exec(new TextDecoder().decode(words[i])); return hex ? Uint8Array.of(parseInt(hex[1], 16)) : words[i]; };
  const e = new Echo(model, (tape, part, layer) => { if (go()) tell({ time: time(), tape, part, layer, counts: { ...used } }); });
  for (let i = 0; i < length && go(); i++) {
    const scores = await e.listen(id); id = loudest(scores); if (id === 1 || !go()) return;
    const best = scores[id]; let sum = 0; for (const v of scores) sum += Math.exp(v - best); // only for the picture: how sure it is
    const top = [...scores.keys()].sort((a, b) => scores[b] - scores[a]).slice(0, 5).map((j) => [new TextDecoder().decode(bytes(j)), Math.exp(scores[j] - best) / sum]);
    tell({ time: time(), word: utf.decode(bytes(id), { stream: true }), scores, top, keys: e.keys.map((k) => k.at(-1)) });
  }
}

const stage = $('stage'), fit = () => { const phone = innerWidth < 700; stage.style.aspectRatio = phone ? '480 / 850' : '16 / 9'; const d = Math.min(devicePixelRatio, 2); stage.width = stage.clientWidth * d; stage.height = stage.clientHeight * d; };
addEventListener('resize', fit); fit();
$('go').onclick = async () => {
  const me = ++running; if ($('go').textContent === 'Stop') { $('go').textContent = 'Let it think'; stopped = performance.now(); return; }
  speakers ??= new AudioContext({ sampleRate: 48000 }); speakers.resume(); $('go').textContent = 'Stop'; $('say').textContent = '';
  try {
    if (!model) await load();
    state = fresh(LENGTH); began = performance.now(); stopped = 0;
    await think((e) => { hear(state, e); if (e.tape?.length > 9000) play(e.tape); }, LENGTH, () => running === me);
  } catch (e) { console.error(e); $('say').textContent = "This browser can't do it, sorry. Try the newest Chrome."; }
  if (running === me) { $('go').textContent = 'Let it think'; running++; stopped = performance.now(); $('say').textContent = (state.text + state.last).trim(); }
};
$('bass').oninput = () => { bass.boost = Number($('bass').value); $('much').textContent = bass.boost ? `+${bass.boost} dB` : 'off'; };
$('mute').onclick = () => { mute = !mute; $('mute').textContent = mute ? 'Sound off' : 'Sound on'; $('mute').setAttribute('aria-pressed', String(mute)); };
let painted = 0;                             // 25 pictures a second are enough, the rest of the time belongs to the sound
(function frame(now = 0) { if (now - painted > 38) { painted = now; paint(stage, state, began ? ((stopped || performance.now()) - began) / 1000 : 0); } requestAnimationFrame(frame); })();
