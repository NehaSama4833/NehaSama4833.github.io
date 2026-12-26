import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pace } from '../src/pace.ts';

const inTenSeconds = (hz: number, wobble = 0) => { const due = pace(); due(1000); let steps = 0; for (let i = 1; i <= hz * 10; i++) steps += due(1000 + (i * 1000) / hz + (i % 2 ? wobble : 0)); return steps; };

test('everything moves equally fast on every screen', () => {
  for (const hz of [5, 10, 24, 30, 48, 60, 75, 90, 120, 144, 165, 240]) { const n = inTenSeconds(hz); assert.ok(Math.abs(n - 600) <= 6, `${hz} Hz: ${n} steps in 10 seconds instead of 600`); }
});

test('an ordinary screen gets exactly one step per picture, even when it wobbles', () => {
  const due = pace(); due(1000);
  for (let i = 1; i < 300; i++) assert.equal(due(1000 + (i * 1000) / 60 + (i % 2 ? 0.9 : 0)), 1);
});

test('coming back to a tab after an hour does not make everything jump', () => { const due = pace(); due(1000); due(1017); assert.ok(due(3_600_000) <= 12); });
