import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Forest, caught, circles, highest, readModel } from '../src/fireflies/glow.js';

const file = (name: string) => readFileSync(new URL(`../${name}`, import.meta.url));

test('fireflies add and subtract correctly', () => {
  let seed = 7; const any = () => { seed = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0; return seed; };
  for (let n = 0; n < 200; n++) {
    const a = Int32Array.from({ length: 32 }, any), b = Int32Array.from({ length: 32 }, any), minus = any(), out = new Int32Array(32); circles(a, b, minus, out);
    const number = (x: Int32Array, lane: number) => x.reduce((v, bits, i) => v | ((bits >>> lane) & 1) << i, 0);
    for (let l = 0; l < 32; l++) assert.equal(number(out, l), (minus >>> l) & 1 ? (number(a, l) - number(b, l)) | 0 : (number(a, l) + number(b, l)) | 0);
  }
});

test('they tell the same story as the original model', () => {
  const raw = file('public/sound/model.bin'), forest = new Forest(readModel(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))), said: number[] = []; let id = 1;
  for (let i = 0; i < 12; i++) { const steps = forest.read(id); let r = steps.next(); while (!r.done) r = steps.next(); id = highest(r.value); said.push(id); }
  assert.deepEqual(said, [403, 407, 261, 378, 432, 383, 286, 261, 376, 298, 315, 421]);
});

test('catch any one of them and the sums are wrong', () => {
  const a = Int32Array.from({ length: 32 }, (_, i) => Math.imul(i + 3, 0x9e3779b9)), b = Int32Array.from({ length: 32 }, (_, i) => Math.imul(i + 5, 0x7f4a7c15)), right = new Int32Array(32), out = new Int32Array(32);
  for (let who = 2; who < 14; who++) { caught.who = -1; circles(a, b, -1, right); caught.who = who; circles(a, b, -1, out); assert.notDeepEqual(out, right, `firefly ${who}`); }
  caught.who = -1;
});

test('the fireflies page has nothing inline', () => assert.ok(!/style=|<script>/.test(file('fireflies/index.html').toString())));
