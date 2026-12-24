import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spread } from '../src/spread.ts';
import type { Bubble } from '../src/spread.ts';

const overlaps = (all: Bubble[]): number => {
  let n = 0;
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j];
    if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2) n++;
  }
  return n;
};

test('bubbles with enough room are not moved', () => {
  const far = [{ x: 100, y: 100, w: 120, h: 44 }, { x: 400, y: 300, w: 120, h: 44 }];
  assert.deepEqual(spread(far, 800, 600), far);
});

test('a crowded ring ends up with no overlaps, inside the page', () => {
  const ring = Array.from({ length: 6 }, (_, i) => ({ x: 300 + 90 * Math.cos(i), y: 200 + 90 * Math.sin(i), w: i === 5 ? 180 : 110, h: 48 }));
  assert.ok(overlaps(ring) > 0);
  const out = spread(ring, 900, 500);
  assert.equal(overlaps(out), 0);
  for (const b of out) assert.ok(b.x - b.w / 2 >= 0 && b.x + b.w / 2 <= 900 && b.y - b.h / 2 >= 0 && b.y + b.h / 2 <= 500);
});

test('a fixed bubble stays put and the other one moves', () => {
  const [hub, other] = spread([{ x: 200, y: 200, w: 100, h: 60, fixed: true }, { x: 230, y: 210, w: 100, h: 44 }], 800, 600);
  assert.deepEqual([hub.x, hub.y], [200, 200]);
  assert.equal(overlaps([hub, other]), 0);
});

test('the input is left alone, and an impossible squeeze still finishes', () => {
  const tight = Array.from({ length: 8 }, () => ({ x: 50, y: 50, w: 90, h: 44 }));
  const before = structuredClone(tight);
  assert.equal(spread(tight, 100, 100).length, 8);
  assert.deepEqual(tight, before);
});
