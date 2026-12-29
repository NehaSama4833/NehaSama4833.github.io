// Nyx's voice. The QR code itself is the voice: everything after the # in the address.
//   #<number>        her whole voice, from one code        #2 or #4        the voice made of two or four codes
//   #4.2.<number>    code 2 of 4: kept until the others are scanned, too
import './styles/q.css';
import { readWords, toSounds, type Words } from './sounds.ts';
import { RATE, plan, readVoice, speak, type Voice } from './voice.ts';

const $ = <T extends Element>(id: string) => document.getElementById(id) as unknown as T;
const text = $<HTMLTextAreaElement>('text'), go = $<HTMLButtonElement>('go'), note = $<HTMLElement>('note'), line = $<SVGSVGElement>('line'), cards = [...document.querySelectorAll<HTMLAnchorElement>('#codes a')];
let voice: Voice | null = null, words: Promise<Words> | null = null, sound: AudioContext | null = null, ear: AnalyserNode | null = null, playing: AudioBufferSourceNode | null = null, asked = 0;
const get = (path: string) => fetch(path).then((r) => { if (!r.ok) throw new Error(path); return r.text(); });
const dictionary = () => (words ??= get('/voice/words.txt').then(readWords).catch((e: unknown) => { words = null; throw e; }));
try { document.documentElement.classList.toggle('dark', localStorage.getItem('theme') === 'dark'); } catch { /* private window */ }

// ---------- which voice ----------
const kept = (n: number): string[] => { try { return JSON.parse(localStorage.getItem(`voice${n}`) ?? '[]') as string[]; } catch { return []; } };
function show(n: number, codes: Voice): void {
  voice = codes; note.textContent = 'ready';
  for (const c of cards) c.setAttribute('aria-current', String(Number(c.dataset['codes']) === n));
  lay(n);
}
function lay(n: number): void { // the codes, big enough for a phone
  const card = cards.find((c) => Number(c.dataset['codes']) === n)!;
  $('howscan').textContent = n === 1 ? 'Open the camera on your phone and hold it close. She fits in this one code.' : `Scan all ${n} with the same phone, in any order. It keeps the ones you already have.`;
  $('big').replaceChildren(...[...card.querySelectorAll('img')].map((img, i) => { const f = document.createElement('figure'), big = new Image(724, 724), c = document.createElement('figcaption'); big.src = img.src; big.alt = `A very dense QR code, ${i + 1} of ${n}`; c.textContent = `${i + 1} of ${n}`; f.append(big, c); return f; }));
}
async function load(): Promise<void> {
  const hash = location.hash.slice(1), me = ++asked, part = /^(?:(2)\.([12])|(4)\.([1-4]))\.(\d{5000,7100})$/.exec(hash);
  if (!hash) return;
  try {
    if (part) {
      const n = Number(part[1] ?? part[3]), have = kept(n); have[Number(part[2] ?? part[4]) - 1] = part[5]!;
      try { localStorage.setItem(`voice${n}`, JSON.stringify(have)); } catch { /* private window: then only this one */ }
      const count = have.filter(Boolean).length;
      if (count < n) { note.textContent = `you have ${count} of ${n} codes. scan the next one!`; return; }
      show(n, readVoice(...have));
    } else if (hash === '2' || hash === '4') {
      note.textContent = 'loading…'; const codes = (await get(`/voice/${hash}.txt`)).trim().split('\n');
      if (me === asked) show(Number(hash), readVoice(...codes));
    } else show(1, readVoice(hash));
    void dictionary().catch(() => {});
  } catch { if (me === asked) { voice = null; note.textContent = "hmm, that didn't work. try again, or click one of the codes."; } }
}

// ---------- the line she stands on moves with her voice ----------
const calm = matchMedia('(prefers-reduced-motion: reduce)'), points = 160, heard = new Float32Array(2048);
function draw(): void {
  const w = line.clientWidth, at = $<HTMLElement>('nyx').offsetLeft + $<HTMLElement>('nyx').offsetWidth / 2; let d = '';
  if (ear && playing) ear.getFloatTimeDomainData(heard); else heard.fill(0);
  for (let i = 0; i <= points; i++) { const x = (i / points) * w, far = Math.abs(x - at) / w; d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${(66 + heard[i * 8]! * 150 * Math.exp(-far * 2.2) * Math.min(1, far * 9) + Math.sin(i / 14) * 1.5).toFixed(1)}`; }
  line.firstElementChild!.setAttribute('d', d);
  if (playing && !calm.matches) requestAnimationFrame(draw);
}

// ---------- speaking ----------
function stop(): void { const was = playing; playing = null; was?.stop(); go.textContent = 'say it'; document.body.classList.remove('talking'); draw(); }
async function say(): Promise<void> {
  const words = text.value.trim();
  if (playing) stop();
  if (!voice) { note.textContent = 'give her a code first.'; cards[0]!.focus(); return; }
  if (!words) { note.textContent = 'type something first.'; text.focus(); return; }
  if (!sound) { sound = new AudioContext(); ear = sound.createAnalyser(); ear.connect(sound.destination); }
  void sound.resume(); // phones only allow sound right after a tap
  const me = ++asked, now = voice; note.textContent = 'thinking…';
  try {
    const sounds = toSounds(words, await dictionary());
    if (me !== asked) return;
    if (!/[a-zæɐɑɔəɛɪʊʌ]/.test(sounds)) { note.textContent = "she can't read that. try english words."; return; }
    const start = performance.now(), wave = speak(plan(now, sounds)), took = performance.now() - start;
    const buffer = sound.createBuffer(1, wave.length, RATE); buffer.copyToChannel(wave as Float32Array<ArrayBuffer>, 0);
    const source = sound.createBufferSource(); source.buffer = buffer; source.connect(ear!); playing = source;
    source.onended = () => { if (playing === source) stop(); };
    source.start(); go.textContent = 'stop'; document.body.classList.add('talking'); draw();
    note.textContent = `made ${buffer.duration.toFixed(1)} s of speech in ${Math.max(1, Math.round(took))} ms, right here`;
  } catch { note.textContent = 'that did not work. check your connection and try again.'; }
}

$('say').addEventListener('submit', (e) => { e.preventDefault(); if (playing) stop(); else void say(); });
text.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void say(); } });
// picking a voice says the same sentence again, so you can hear the difference
for (const c of cards) c.addEventListener('click', (e) => { e.preventDefault(); if (playing) stop(); history.replaceState(null, '', c.getAttribute('href')); void load().then(() => { if (voice) void say(); }); });
addEventListener('hashchange', () => { if (playing) stop(); void load(); });
addEventListener('resize', draw); $('nyx').addEventListener('load', draw);
draw(); lay(1); void load();
