// The page behind the QR code. The code itself is the voice: everything after the # in the address.
import './styles/q.css';
import { readWords, toSounds, type Words } from './sounds.ts';
import { RATE, plan, readVoice, speak, type Voice } from './voice.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const text = $<HTMLTextAreaElement>('text'), go = $<HTMLButtonElement>('go'), note = $('note'), digits = $('digits');
let voice: Voice | null = null, words: Promise<Words> | null = null, sound: AudioContext | null = null, playing: AudioBufferSourceNode | null = null;
const dictionary = () => (words ??= fetch('/voice/words.txt').then((r) => { if (!r.ok) throw new Error('no dictionary'); return r.text(); }).then(readWords).catch((e: unknown) => { words = null; throw e; }));

function load(): void {
  const number = decodeURIComponent(location.hash.slice(1)).trim();
  $('bad').textContent = '';
  try { voice = number ? readVoice(number) : null; } catch { voice = null; $('bad').textContent = "Hmm, that number isn't a voice. Maybe the scan missed a bit. Try again, or click the code."; }
  $('mute').hidden = !!voice; $('talk').hidden = !voice;
  if (voice) { digits.textContent = number; void dictionary().catch(() => {}); scrollTo(0, 0); }
}

function stop(): void { playing?.stop(); playing = null; go.textContent = 'Say it'; document.body.classList.remove('talking'); digits.style.removeProperty('--at'); }

async function say(): Promise<void> {
  const line = text.value.trim();
  if (playing) { stop(); return; }
  if (!voice || !line) { note.textContent = 'Type something first.'; text.focus(); return; }
  sound ??= new AudioContext(); void sound.resume(); // phones only allow sound right after a tap
  note.textContent = 'thinking…';
  try {
    const sounds = toSounds(line, await dictionary());
    if (!/[a-zæɐɑɔəɛɪʊʌ]/.test(sounds)) { note.textContent = "She can't read that. Try English words."; return; }
    const start = performance.now(), wave = speak(plan(voice, sounds)), took = performance.now() - start;
    const buffer = sound.createBuffer(1, wave.length, RATE); buffer.copyToChannel(wave as Float32Array<ArrayBuffer>, 0);
    const now = sound.createBufferSource(); now.buffer = buffer; now.connect(sound.destination); playing = now;
    now.onended = () => { if (playing === now) stop(); };
    const began = sound.currentTime; now.start(); go.textContent = 'Stop'; document.body.classList.add('talking');
    note.textContent = `made ${buffer.duration.toFixed(1)} s of speech in ${Math.max(1, Math.round(took))} ms, right here`;
    const follow = () => { if (playing !== now) return; digits.style.setProperty('--at', `${Math.min(100, ((sound!.currentTime - began) / buffer.duration) * 100).toFixed(1)}%`); requestAnimationFrame(follow); };
    follow();
  } catch { note.textContent = 'That did not work. Check your connection and try again.'; }
}

$('say').addEventListener('submit', (e) => { e.preventDefault(); void say(); });
text.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void say(); } });
for (const b of document.querySelectorAll<HTMLButtonElement>('.tries button')) b.addEventListener('click', () => { stop(); text.value = b.textContent!; void say(); });
addEventListener('hashchange', () => { stop(); load(); if (voice) document.querySelector<HTMLElement>('#talk h1')!.focus(); });
load();
