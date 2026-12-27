import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { number, readWords, toSounds } from '../src/sounds.ts';
import { RATE, plan, readVoice, speak } from '../src/voice.ts';

const file = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'), page = file('q/index.html'), words = readWords(file('public/voice/words.txt')), digits = /id="code" href="#(\d+)"/.exec(page)![1]!;

test('the number in the QR code is a whole voice, as big as the page says', () => {
  assert.equal(digits.length, 6531); assert.ok(page.includes('6,531 digits'));
  const voice = readVoice(digits), all = Object.values(voice), weights = all.slice(0, 10).reduce((n, w) => n + w.length, 0);
  assert.equal(weights, 6503); assert.ok(page.includes('6,503 weights'));
  assert.ok(all.every((w) => w.every(Number.isFinite)));
  for (const broken of ['', '12', 'abc', `${digits}x`, '1'.repeat(9000)]) assert.throws(() => readVoice(broken), /not a voice/);
});

test('she says a sentence, and it is sound, not silence or noise without end', () => {
  const voice = readVoice(digits), frames = plan(voice, toSounds('Nothing ships without passing my exam.', words)), wave = speak(frames), seconds = wave.length / RATE;
  assert.ok(seconds > 2 && seconds < 5, `${seconds} s`); assert.ok(wave.every((v) => Number.isFinite(v) && Math.abs(v) <= 1));
  assert.ok(wave.reduce((s, v) => s + v * v, 0) / wave.length > 0.001, 'too quiet');
  assert.deepEqual(speak(frames), wave, 'the same words have to sound the same every time');
  const pitch = frames.filter((f) => f[15]! > 0.5).map((f) => Math.exp(f[12]!)); assert.ok(Math.min(...pitch) > 90 && Math.max(...pitch) < 400);
});

test('text turns into the right sounds', () => {
  const said: [string, string][] = [['See you later?', 'sˈiː juː lˈeɪɾɚ?'], ['Does it work on your machine?', 'dˈʌz ɪt wˈɜːk ˌɔn jʊɹ məʃˈiːn?'], ['flowguard', 'flˈoʊɡˌɑːɹd.'], ['the apple', 'ðiː ˈæpəl.'], ['QR', 'kjˈuː ˈɑːɹ.']];
  for (const [text, want] of said) assert.equal(toSounds(text, words), want, text);
  assert.equal(number(1055744), 'one million fifty five thousand seven hundred forty four'); assert.equal(number(100), 'one hundred'); assert.equal(number(0), 'zero');
});

test('strange text never breaks her', () => {
  const voice = readVoice(digits);
  for (const text of ['', '...', '🙂', 'नमस्ते', '<script>alert(1)</script>', 'zzxqv', "''''", '9'.repeat(160), 'a'.repeat(160), 'É, ça va?', '3.14%', 'WHAT? NO! ok...']) { const sounds = toSounds(text, words); if (sounds) assert.ok(plan(voice, sounds).every((f) => f.every(Number.isFinite)), text); }
});

test('the page gives credit and tells what is not in the code', () => { for (const s of ['Kokoro', 'sanoTTS', 'Ampixa Labs', 'on this page, not in the code']) assert.ok(page.includes(s), s); });
