import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';

const file = (name: string) => readFileSync(new URL(`../${name}`, import.meta.url));

test('the sound page serves the original model, unchanged', () => {
  const b = file('public/sound/model.bin');
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map((i) => b.readInt32LE(i * 4)), [64, 172, 5, 8, 4, 512, 512]);
  assert.equal(b.length, 1056540);
  assert.equal(statSync(new URL('../public/sound/words.bin', import.meta.url)).size, 6227);
});

test('without bass boost nothing touches the calculation', () => {
  const src = file('src/sound/echo.js').toString();
  assert.ok(src.includes('bass = { boost: 0 }') && src.includes('bass.boost ? this.boosted() : this.c.destination'));
});

test('the sound page works with the audio effects and has nothing inline', () => {
  const src = file('src/sound/echo.js').toString();
  for (const effect of ['createConvolver', 'createGain', 'createWaveShaper']) assert.ok(src.includes(effect), effect);
  assert.ok(!/style=|<script>/.test(file('sound/index.html').toString()), 'nothing inline, or the page is blocked by its own rules');
});
