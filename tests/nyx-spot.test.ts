import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickSpot } from '../src/nyx-spot.ts';

const at = (x: number, y: number, w = 100, h = 40) => ({ left: x - w / 2, right: x + w / 2, top: y - h / 2, bottom: y + h / 2 });
const left = { x: 100, y: 300 }, right = { x: 700, y: 300 };

test('with nothing in the way she takes the first spot', () => {
  assert.deepEqual(pickSpot([left, right], 100, 200, [], []), left);
});

test('she moves off a button', () => {
  assert.deepEqual(pickSpot([left, right], 100, 200, [at(100, 300)], []), right);
});

test('she would rather cover some text than a button', () => {
  assert.deepEqual(pickSpot([left, right], 100, 200, [at(100, 300)], [at(700, 300), at(700, 250), at(700, 350)]), right);
});

test('between two spots over text she takes the one that hides less', () => {
  assert.deepEqual(pickSpot([left, right], 100, 200, [], [at(100, 300), at(100, 250), at(700, 300, 40, 20)]), right);
});

test('no spots, no answer', () => { assert.equal(pickSpot([], 100, 200, [], []), null); });

test('on a page that is full of text there is no good spot', () => {
  const lines = Array.from({ length: 20 }, (_, i) => at(400, 210 + i * 10, 800, 8));
  assert.equal(pickSpot([left, right], 100, 200, [], lines, 0.15), null);
  assert.deepEqual(pickSpot([left, right], 100, 200, [], [at(100, 300), at(700, 300, 40, 20)], 0.15), right);
});
