import { test } from 'node:test';
import assert from 'node:assert/strict';
import { overload, trial } from '../src/overload.ts';

// What the real experiment measured (plumbline, results/h1_demo_output.txt): requests per second -> p99 in seconds
const MEASURED = [{ rate: 2, truth: 1.288, closed: 1.256 }, { rate: 4, truth: 1.967, closed: 1.265 }, { rate: 12, truth: 18.48, closed: 1.285 }];

test('the version in the notebook agrees with the real measurements', () => {
  for (const { rate, truth, closed } of MEASURED) {
    const toy = overload(rate);
    assert.ok(Math.abs(toy.truth / truth - 1) < 0.15, `${rate} req/s: really ${truth} s, here ${toy.truth.toFixed(2)} s`);
    assert.ok(Math.abs(toy.closed / closed - 1) < 0.08, `${rate} req/s: the client said ${closed} s, here ${toy.closed.toFixed(2)} s`);
  }
});

test('the busier the server, the bigger the lie', () => {
  const lies = [2, 4, 6, 8, 10, 12, 14].map((rate) => { const { truth, closed } = overload(rate); return truth / closed; });
  lies.slice(1).forEach((lie, i) => assert.ok(lie > lies[i]!, `${lies.map((x) => x.toFixed(1))}`));
  assert.ok(lies[0]! < 1.15 && lies.at(-1)! > 12);
});

test('the same seed gives the same run', () => assert.deepEqual(trial(7, 3), trial(7, 3)));
