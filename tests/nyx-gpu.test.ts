import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fits, read } from '../src/nyx-gpu.ts';

const file = (f: string) => readFileSync(new URL(`../nyx/${f}`, import.meta.url), 'utf8').split('\n').filter((l) => l && !l.startsWith('#'));
const cards = Object.fromEntries(file('gpus.txt').map((l) => l.split(' = ') as [string, string])), says = (q: string) => fits(q, cards)?.text ?? '';

test('the sums on the exam are right, whatever her brain thinks of the question', () => {
  const paper = file('exam/steps.txt').filter((l) => l.startsWith('do:gpu = ')).map((l) => l.slice(9).split(' => ') as [string, string]);
  assert.ok(paper.length >= 24);
  for (const [q, words] of paper) if (!words.startsWith('7B on')) for (const w of words.split(' | ')) assert.ok(says(q).toLowerCase().includes(w.toLowerCase()), `${q}: ${w} is not in "${says(q)}"`);
});

test('every number in an answer is also in the steps she shows', () => {
  for (const q of ['7b on 8gb', '13b in 4 bit on a 4090', '70b on two 3090s', 'what fits on a t4', 'how much for a 1.5b in fp32', '405b on 24 gb', '14b int8 on a 3070', 'gpt2 on 4 gb']) {
    const { text, steps } = fits(q, cards)!;
    for (const n of text.match(/\d+(?:\.\d+)?/g)!) assert.ok(new RegExp(`(?<![\\d.])${n}(?![\\d])`).test(`${q} ${steps.join(' ')}`), `${q}: ${n} in "${text}"`);
  }
});

test('sizes, bits and memory are not mixed up', () => {
  const see = (q: string) => { const { billions, bits, memory } = read(q, cards); return [billions, bits, memory]; };
  assert.deepEqual(see('8b in 8 bit on 8 gb'), [8, 8, 8]);
  assert.deepEqual(see('llama3.1-8b-instruct fp16 rtx4060ti'), [8, 16, 8]);
  assert.deepEqual(see('qwen2.5-14b q4_k_m, 12GB vram'), [14, 4, 12]);
  assert.deepEqual(see('70b on 2x 4090'), [70, null, 48]);
  assert.deepEqual(see('laptop 4090'), [null, null, 16]);
  assert.deepEqual(see('16 gb 4060 ti'), [null, null, 16]);
  assert.deepEqual(see('mixtral 8x7b'), [46.7, null, null]);
  assert.deepEqual(see('7b on an a10g'), [7, null, 24]);
  assert.deepEqual(see('what is her cgpa'), [null, null, null]);
  assert.deepEqual(see('10 million users'), [null, null, null]);
});

test('no card has a silly amount of memory', () => {
  for (const [name, gb] of Object.entries(cards)) for (const n of gb.split(/ or | \/ /).map(Number)) assert.ok(n >= 4 && n <= 192, `${name}: ${gb}`);
});
